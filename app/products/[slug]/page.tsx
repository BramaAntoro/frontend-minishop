'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { getPublicProduct } from '@/lib/catalog';
import type { ProductDetail } from '@/types/catalog';
import { ApiError } from '@/types/auth';
import { formatRupiah } from '@/lib/format';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { PublicShell } from '@/components/public/PublicShell';
import { Spinner } from '@/components/ui/Spinner';

function ProductDetailContent() {
  const { slug } = useParams<{ slug: string }>();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState('');
  const { addItem } = useCart();
  const { showToast } = useToast();
  useEffect(() => { const controller = new AbortController(); getPublicProduct(slug, controller.signal).then((data) => { if (!controller.signal.aborted) { setProduct(data); setState('ready'); document.title = `${data.name} | MiniShop`; } }).catch((reason) => { if (reason instanceof DOMException && reason.name === 'AbortError') return; if (reason instanceof ApiError && reason.status === 404) setState('missing'); else { setError(reason instanceof ApiError ? reason.message : 'Gagal memuat produk.'); setState('error'); } }); return () => controller.abort(); }, [slug]);
  if (state === 'loading') return <PublicShell><div className="flex min-h-64 items-center justify-center"><Spinner className="h-6 w-6" label="Memuat produk..." /></div></PublicShell>;
  if (state === 'missing') return <PublicShell><div className="rounded border border-line bg-snow p-8 text-center"><h1 className="font-display text-3xl font-bold">Produk tidak ditemukan</h1><Link href="/" className="mt-4 inline-block text-glacier underline">Kembali ke katalog</Link></div></PublicShell>;
  if (state === 'error') return <PublicShell><p role="alert" className="text-danger">{error}</p></PublicShell>;
  if (!product) return null;
  const add = () => { const message = addItem(product, quantity); showToast(message ?? 'Ditambahkan ke keranjang.', message ? 'info' : 'success'); };
  return <PublicShell><div className="mb-5"><Link href="/" className="text-sm text-glacier hover:underline">‹ Kembali ke katalog</Link></div><div className="grid gap-8 md:grid-cols-2"><div className="relative aspect-square overflow-hidden rounded border border-line bg-mist">{product.image_url ? <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" onError={(event) => { event.currentTarget.style.display = 'none'; }} /> : <div className="flex h-full items-center justify-center text-slate">Tidak ada gambar</div>}</div><div className="space-y-4"><h1 className="font-display text-4xl font-bold text-spruce">{product.name}</h1><p className="text-2xl font-bold">{formatRupiah(product.price)}</p><p className="text-slate">{product.description}</p><p className="text-sm text-slate">Kategori: {product.category?.name ?? '-'}</p><p className="font-semibold">{product.stock === 0 ? 'Stok habis' : product.stock <= 5 ? `Tersisa ${product.stock}` : `Stok tersedia (${product.stock})`}</p>{product.stock > 0 ? <div className="flex items-center gap-3"><label htmlFor="quantity" className="text-sm font-semibold">Jumlah</label><input id="quantity" type="number" min={1} max={product.stock} value={quantity} onChange={(e) => setQuantity(Math.max(1, Math.min(product.stock, Number(e.target.value) || 1)))} className="h-10 w-20 rounded border border-stone px-2" /><button type="button" onClick={add} className="rounded bg-spruce px-5 py-2.5 font-semibold text-snow">Tambah ke keranjang</button></div> : null}</div></div></PublicShell>;
}

export default function ProductDetailPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><Spinner className="h-6 w-6" label="Memuat produk..." /></div>}>
      <ProductDetailContent />
    </Suspense>
  );
}
