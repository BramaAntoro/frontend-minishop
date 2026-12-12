import type { PaginationLinks, PaginationMeta } from '@/types/product';

export interface Category { id: number; name: string; slug: string; products_count?: number; }
export interface Product { id: number; name: string; slug: string; price: string; image_url: string | null; stock: number; created_at: string; category?: Category | null; description?: string | null; }
export interface ProductDetail extends Product { description: string | null; category: Category | null; }
export interface CatalogResponse { data: Product[]; meta: PaginationMeta; links?: PaginationLinks; }
