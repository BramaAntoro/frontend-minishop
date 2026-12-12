export interface Category {
  id: number;
  name: string;
  slug: string;
  products_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface CategoryPayload {
  name: string;
}

export interface ProductCategoryRef {
  id: number;
  name: string;
  slug?: string;
}

export interface Product {
  id: number;
  category_id: number;
  category?: ProductCategoryRef | null;
  name: string;
  slug: string;
  description: string | null;
  price: string;
  stock: number;
  image_url: string | null;
  created_at?: string;
  updated_at?: string;
  deleted_at: string | null;
}

export interface ProductPayload {
  category_id: number;
  name: string;
  description: string | null;
  price: string | number;
  stock: number;
  image_url: string | null;
  image?: File | null;
}

export interface PaginationMeta {
  current_page: number;
  limit: number;
  total: number;
  last_page: number;
}

export interface PaginationLinks {
  first?: string | null;
  last?: string | null;
  prev?: string | null;
  next?: string | null;
}

export type ProductStatusFilter = 'active' | 'trashed' | 'all';
export type ProductSortField = 'name' | 'price' | 'stock' | 'created_at';
export type SortDirection = 'asc' | 'desc';

export interface AdminProductsQuery {
  search?: string;
  category_id?: string;
  status?: ProductStatusFilter;
  page?: number;
  limit?: number;
  sort?: ProductSortField;
  direction?: SortDirection;
}
