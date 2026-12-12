import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/types/auth';
import type { AdminOrdersQuery, AdminOrdersResponse, OrderDetail } from '@/types/order';

export async function getAdminOrders(query: AdminOrdersQuery, signal?: AbortSignal): Promise<AdminOrdersResponse> {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== '') params.set(key, String(value));
  });
  const qs = params.toString();
  return apiFetch<AdminOrdersResponse>(`/api/admin/orders${qs ? `?${qs}` : ''}`, { method: 'GET', signal });
}

export async function getAdminOrder(id: number | string, signal?: AbortSignal): Promise<OrderDetail> {
  const response = await apiFetch<ApiResponse<OrderDetail>>(`/api/admin/orders/${id}`, { method: 'GET', signal });
  return response.data;
}
