import type { PaginationLinks, PaginationMeta } from '@/types/product';

export type OrderStatus = 'pending' | 'completed' | 'cancelled';

export interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_email: string;
  total_amount: string;
  status: OrderStatus;
  items_count: number;
  created_at: string;
}

export interface OrderItem {
  id: number;
  product_id: number | null;
  product_name: string;
  price: string;
  quantity: number;
  subtotal: string;
}

export interface OrderDetail extends Order {
  updated_at: string;
  items: OrderItem[];
}

export interface AdminOrdersQuery {
  search?: string;
  status?: OrderStatus;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
  sort?: 'created_at' | 'total_amount';
  direction?: 'asc' | 'desc';
}

export interface AdminOrdersResponse {
  data: Order[];
  meta: PaginationMeta;
  links?: PaginationLinks;
}
