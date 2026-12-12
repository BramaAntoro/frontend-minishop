import { ApiError, type ValidationErrors } from '@/types/auth';

const NETWORK_ERROR_MESSAGE = 'Tidak dapat terhubung ke server. Periksa koneksi Anda.';

function getApiBaseUrl(): string {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  return baseUrl ? baseUrl.replace(/\/+$/, '') : '';
}

export interface ApiFetchOptions extends Omit<RequestInit, 'headers'> {
  headers?: Record<string, string>;
}

export async function apiFetch<T = unknown>(endpoint: string, options: ApiFetchOptions = {}): Promise<T> {
  const { headers: customHeaders, ...fetchOptions } = options;
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) throw new ApiError(0, NETWORK_ERROR_MESSAGE);
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  let response: Response;
  try {
    response = await fetch(`${baseUrl}${normalizedEndpoint}`, {
      ...fetchOptions,
      headers: {
        Accept: 'application/json',
        ...(fetchOptions.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...customHeaders,
      },
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError(0, NETWORK_ERROR_MESSAGE);
  }
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) throw new ApiError(response.status || 0, NETWORK_ERROR_MESSAGE);
  let payload: unknown;
  try { payload = await response.json(); } catch { throw new ApiError(response.status || 0, NETWORK_ERROR_MESSAGE); }
  if (!response.ok) {
    const body = (payload && typeof payload === 'object' ? payload : {}) as { message?: unknown; errors?: unknown; data?: unknown };
    const message = response.status === 429
      ? 'Terlalu banyak permintaan. Coba lagi beberapa saat lagi.'
      : typeof body.message === 'string' && body.message.trim() ? body.message : 'Terjadi kesalahan pada server.';
    const errors = body.errors && typeof body.errors === 'object' ? body.errors as ValidationErrors : undefined;
    throw new ApiError(response.status, message, errors, body.data);
  }
  return payload as T;
}
