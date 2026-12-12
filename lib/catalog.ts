import { apiFetch } from '@/lib/api';
import type { Category, CatalogResponse, ProductDetail } from '@/types/catalog';

export function resolveImageUrl(value: string | null): string | null {
  if (!value) return null;
  if (value.includes('/storage/')) {
    const api = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/$/, '').replace(/\/api$/, '');
    if (api) return `${api}${value.slice(value.indexOf('/storage/'))}`;
  }
  return value;
}

export async function getPublicCategories(signal?: AbortSignal): Promise<Category[]> { const response = await apiFetch<{ data: Category[] }>('/api/categories', { method: 'GET', signal }); return response.data; }
export async function getPublicProducts(query: Record<string, string | number | undefined>, signal?: AbortSignal): Promise<CatalogResponse> { const params = new URLSearchParams(); Object.entries(query).forEach(([key, value]) => { if (value !== undefined && value !== '') params.set(key, String(value)); }); const qs = params.toString(); const response = await apiFetch<CatalogResponse>(`/api/products${qs ? `?${qs}` : ''}`, { method: 'GET', signal }); return { ...response, data: response.data.map((product) => ({ ...product, image_url: resolveImageUrl(product.image_url) })) }; }
export async function getPublicProduct(slug: string, signal?: AbortSignal): Promise<ProductDetail> { const response = await apiFetch<{ data: ProductDetail }>(`/api/products/${encodeURIComponent(slug)}`, { method: 'GET', signal }); return { ...response.data, image_url: resolveImageUrl(response.data.image_url) }; }
