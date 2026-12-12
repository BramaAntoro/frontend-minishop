import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/types/auth';
export interface CheckoutPayload { customer_name: string; customer_email: string; items: { product_id: number; quantity: number }[]; }
export interface OrderItem { product_id: number | null; product_name: string; price: string; quantity: number; subtotal: string; }
export interface Order { id: number; order_number: string; customer_name: string; customer_email: string; total_amount: string; status: string; created_at: string; items: OrderItem[]; }
export async function checkout(payload: CheckoutPayload): Promise<Order> { const response = await apiFetch<ApiResponse<Order>>('/api/checkout', { method: 'POST', body: JSON.stringify(payload) }); return response.data; }
