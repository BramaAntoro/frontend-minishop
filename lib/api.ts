import { ApiError, type ApiResponse, type LoginPayload, type User, type ValidationErrors } from '@/types/auth';
import { getStoredToken, removeStoredToken } from '@/lib/storage';

const NETWORK_ERROR_MESSAGE = 'Tidak dapat terhubung ke server. Periksa koneksi Anda.';

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

function defaultOnUnauthorized(): void {
  removeStoredToken();
  if (typeof window !== 'undefined') {
    window.history.replaceState(null, '', '/admin/login?expired=1');
    window.dispatchEvent(new PopStateEvent('popstate'));
  }
}

function getApiBaseUrl(): string {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) {
    return '';
  }
  return baseUrl.replace(/\/+$/, '');
}

export interface ApiFetchOptions extends Omit<RequestInit, 'headers'> {
  headers?: Record<string, string>;
  token?: string | null;
  skipUnauthorizedHandler?: boolean;
}

function isLoginEndpoint(endpoint: string): boolean {
  const normalized = endpoint.split('?')[0].replace(/\/+$/, '');
  return normalized === '/api/login';
}

export async function apiFetch<T = unknown>(
  endpoint: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const { token: explicitToken, headers: customHeaders, skipUnauthorizedHandler, ...fetchOptions } = options;

  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError(0, NETWORK_ERROR_MESSAGE);
  }

  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${baseUrl}${normalizedEndpoint}`;

  const authToken = explicitToken !== undefined ? explicitToken : getStoredToken();

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(fetchOptions.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...customHeaders,
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...fetchOptions,
      headers,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(0, NETWORK_ERROR_MESSAGE);
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new ApiError(response.status || 0, NETWORK_ERROR_MESSAGE);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(response.status || 0, NETWORK_ERROR_MESSAGE);
  }

  if (!response.ok) {
    const errorBody = (payload && typeof payload === 'object' ? payload : {}) as {
      message?: unknown;
      errors?: unknown;
      data?: unknown;
    };

    const message =
      typeof errorBody.message === 'string' && errorBody.message.trim().length > 0
        ? errorBody.message
        : 'Terjadi kesalahan pada server.';

    const errors =
      errorBody.errors && typeof errorBody.errors === 'object'
        ? (errorBody.errors as ValidationErrors)
        : undefined;

    if (
      response.status === 401 &&
      Boolean(authToken) &&
      !isLoginEndpoint(normalizedEndpoint) &&
      !skipUnauthorizedHandler
    ) {
      if (unauthorizedHandler) {
        unauthorizedHandler();
      } else {
        defaultOnUnauthorized();
      }
    }

    throw new ApiError(response.status, message, errors, errorBody.data);
  }

  return payload as T;
}

export async function loginRequest(email: string, password: string): Promise<ApiResponse<LoginPayload>> {
  return apiFetch<ApiResponse<LoginPayload>>('/api/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    token: null,
  });
}

export async function logoutRequest(tokenOverride?: string | null): Promise<void> {
  await apiFetch('/api/logout', {
    method: 'POST',
    token: tokenOverride,
    skipUnauthorizedHandler: true,
  });
}

export async function getUserRequest(tokenOverride?: string | null): Promise<User> {
  const response = await apiFetch<User | ApiResponse<User>>('/api/user', {
    method: 'GET',
    token: tokenOverride,
  });

  if (response && typeof response === 'object' && 'data' in response && response.data) {
    return response.data;
  }

  return response as User;
}
