import { apiFetch } from '@/lib/api';
import type { ApiResponse, ValidationErrors } from '@/types/auth';
import type { Category, CategoryPayload, PaginationLinks, PaginationMeta } from '@/types/product';

export interface AdminCategoriesQuery {
  search?: string;
  page?: number;
  limit?: number;
  sort?: 'name' | 'created_at';
  direction?: 'asc' | 'desc';
}

export interface AdminCategoriesResponse {
  data: Category[];
  meta: PaginationMeta;
  links?: PaginationLinks;
}

export type DeleteCategoryResult =
  | { type: 'success' }
  | { type: 'blocked'; message: string }
  | { type: 'needs_confirmation'; message: string; trashed_products_count: number }
  | { type: 'not_found' };

export async function getAdminCategories(
  query: AdminCategoriesQuery,
  signal?: AbortSignal,
): Promise<AdminCategoriesResponse> {
  const params = new URLSearchParams();
  if (query.search) params.set('search', query.search);
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(Math.min(query.limit, 100)));
  if (query.sort) params.set('sort', query.sort);
  if (query.direction) params.set('direction', query.direction);
  const qs = params.toString();
  const response = await apiFetch<AdminCategoriesResponse>(`/api/admin/categories${qs ? `?${qs}` : ''}`, {
    method: 'GET', signal,
  });
  return response;
}

export async function getAdminCategory(id: number | string, signal?: AbortSignal): Promise<Category> {
  const response = await apiFetch<ApiResponse<Category>>(`/api/admin/categories/${id}`, { method: 'GET', signal });
  return response.data;
}

export async function createAdminCategory(payload: CategoryPayload): Promise<Category> {
  const response = await apiFetch<ApiResponse<Category>>('/api/admin/categories', {
    method: 'POST', body: JSON.stringify(payload),
  });
  return response.data;
}

export async function updateAdminCategory(id: number | string, payload: CategoryPayload): Promise<Category> {
  const response = await apiFetch<ApiResponse<Category>>(`/api/admin/categories/${id}`, {
    method: 'PATCH', body: JSON.stringify(payload),
  });
  return response.data;
}

export async function deleteAdminCategory(id: number | string, confirm = false): Promise<DeleteCategoryResult> {
  try {
    await apiFetch(`/api/admin/categories/${id}${confirm ? '?confirm=true' : ''}`, { method: 'DELETE' });
    return { type: 'success' };
  } catch (error) {
    const apiError = error as { status?: number; message?: string; data?: unknown };
    if (apiError.status === 404) return { type: 'not_found' };
    if (apiError.status === 409) {
      const data = apiError.data as { requires_confirmation?: boolean; trashed_products_count?: number } | undefined;
      if (data?.requires_confirmation) {
        return {
          type: 'needs_confirmation',
          message: apiError.message ?? 'Kategori memerlukan konfirmasi.',
          trashed_products_count: data.trashed_products_count ?? 0,
        };
      }
      return { type: 'blocked', message: apiError.message ?? 'Kategori tidak dapat dihapus.' };
    }
    throw error;
  }
}

export function getValidationErrors(error: unknown): ValidationErrors | undefined {
  return (error as { errors?: ValidationErrors }).errors;
}
