import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/types/auth';
import type {
  AdminProductsQuery,
  Category,
  PaginationLinks,
  PaginationMeta,
  Product,
  ProductPayload,
} from '@/types/product';

export interface AdminProductsResponse {
  data: Product[];
  meta: PaginationMeta;
  links?: PaginationLinks;
}

export async function getCategories(signal?: AbortSignal): Promise<Category[]> {
  const response = await apiFetch<ApiResponse<Category[]>>('/api/categories', {
    method: 'GET',
    signal,
  });
  return response.data;
}

export async function getAdminProducts(
  query: AdminProductsQuery,
  signal?: AbortSignal,
): Promise<AdminProductsResponse> {
  const params = new URLSearchParams();

  if (query.search) {
    params.set('search', query.search);
  }
  if (query.category_id) {
    params.set('category_id', query.category_id);
  }
  if (query.status) {
    params.set('status', query.status);
  }
  if (query.page) {
    params.set('page', String(query.page));
  }
  if (query.limit) {
    params.set('limit', String(Math.min(query.limit, 100)));
  }
  if (query.sort) {
    params.set('sort', query.sort);
  }
  if (query.direction) {
    params.set('direction', query.direction);
  }

  const qs = params.toString();
  const endpoint = qs ? `/api/admin/products?${qs}` : '/api/admin/products';

  const response = await apiFetch<{
    success: boolean;
    message: string;
    data: Product[];
    meta: PaginationMeta;
    links?: PaginationLinks;
  }>(endpoint, {
    method: 'GET',
    signal,
  });

  return {
    data: response.data,
    meta: response.meta,
    links: response.links,
  };
}

export async function getAdminProduct(id: number | string, signal?: AbortSignal): Promise<Product> {
  const response = await apiFetch<ApiResponse<Product>>(`/api/admin/products/${id}`, {
    method: 'GET',
    signal,
  });
  return response.data;
}

export async function createAdminProduct(payload: ProductPayload): Promise<Product> {
  const body = productFormData(payload);
  const response = await apiFetch<ApiResponse<Product>>('/api/admin/products', {
    method: 'POST',
    body,
  });
  return response.data;
}

export async function updateAdminProduct(
  id: number | string,
  payload: Partial<ProductPayload>,
): Promise<Product> {
  const body = productFormData(payload);
  body.append('_method', 'PATCH');
  const response = await apiFetch<ApiResponse<Product>>(`/api/admin/products/${id}`, {
    method: 'POST',
    body,
  });
  return response.data;
}

function productFormData(payload: Partial<ProductPayload>): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined) continue;
    if (key === 'image_url' && payload.image instanceof File) continue;
    if (key === 'image' && value instanceof File) {
      form.append(key, value);
    } else if (value === null) {
      form.append(key, '');
    } else {
      form.append(key, String(value));
    }
  }

  return form;
}

export async function deleteAdminProduct(id: number | string): Promise<void> {
  await apiFetch(`/api/admin/products/${id}`, {
    method: 'DELETE',
  });
}
