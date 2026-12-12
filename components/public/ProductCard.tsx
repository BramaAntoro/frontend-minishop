'use client';
import Link from 'next/link';
import type { Product } from '@/types/catalog';
import { formatRupiah } from '@/lib/format';
export function ProductCard({ product, onAdd }: { product: Product; onAdd: (product: Product) => void }) {
  return <article className="overflow-hidden rounded border border-line bg-snow"><Link href={`/products/${product.slug}`} className="block"><div className="relative aspect-[4/3] bg-mist">{product.image_url ? <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" onError={(event) => { event.currentTarget.style.display = 'none'; }} /> : <div className="flex h-full items-center justify-center text-sm text-slate">Tidak ada gambar</div>}</div><div className="space-y-1 p-4"><h2 className="font-semibold text-spruce">{product.name}</h2>{product.category ? <p className="text-xs text-slate">{product.category.name}</p> : null}<p className="font-bold text-spruce">{formatRupiah(product.price)}</p></div></Link><div className="px-4 pb-4">{product.stock === 0 ? <span className="text-sm font-semibold text-danger">Stok habis</span> : <button type="button" onClick={() => onAdd(product)} className="w-full rounded bg-spruce px-3 py-2 text-sm font-semibold text-snow">Tambah ke keranjang</button>}</div></article>;
}
