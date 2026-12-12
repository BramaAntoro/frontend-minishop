'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { getAdminOrder } from '@/lib/adminOrders';
import { formatRupiah } from '@/lib/format';
import { ApiError } from '@/types/auth';
import type { OrderDetail } from '@/types/order';
import { ORDERS_RETURN_STORAGE_KEY } from '@/lib/adminOrdersReturn';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FormError } from '@/components/ui/FormError';
import { Spinner } from '@/components/ui/Spinner';

const statusMap = { pending: { label: 'Pending', variant: 'warning' as const }, completed: { label: 'Selesai', variant: 'success' as const }, cancelled: { label: 'Dibatalkan', variant: 'danger' as const } };
const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>(); const [order, setOrder] = useState<OrderDetail | null>(null); const [state, setState] = useState<'loading' | 'ready' | 'not_found' | 'error'>('loading'); const [error, setError] = useState(''); const [retry, setRetry] = useState(0);
  const backUrl = typeof window === 'undefined' || !ORDERS_RETURN_STORAGE_KEY ? '/admin/orders' : window.sessionStorage.getItem(ORDERS_RETURN_STORAGE_KEY) || '/admin/orders';
  useEffect(() => { const controller = new AbortController(); getAdminOrder(id, controller.signal).then((data) => { if (!controller.signal.aborted) { setOrder(data); setState('ready'); } }).catch((reason) => { if (reason instanceof DOMException && reason.name === 'AbortError') return; if (reason instanceof ApiError && reason.status === 404) setState('not_found'); else { setError(reason instanceof ApiError ? reason.message : 'Gagal memuat detail order.'); setState('error'); } }); return () => controller.abort(); }, [id, retry]);
  if (state === 'loading') return <div className="flex min-h-[240px] items-center justify-center"><Spinner className="h-5 w-5" label="Memuat detail order..." /></div>;
  if (state === 'not_found') return <div className="max-w-lg rounded border border-line bg-snow p-6"><h1 className="font-display text-2xl font-bold text-spruce">Order tidak ditemukan</h1><Link href={backUrl} className="mt-5 inline-flex h-10 items-center rounded bg-spruce px-4 text-sm font-semibold text-snow">Kembali ke daftar</Link></div>;
  if (state === 'error') return <div className="max-w-lg space-y-4"><FormError message={error} variant="banner" /><button type="button" onClick={() => setRetry((value) => value + 1)} className="h-10 rounded bg-spruce px-4 text-sm font-semibold text-snow">Coba lagi</button></div>;
  if (!order) return null;
  return <section className="space-y-6"><div><Link href={backUrl} className="text-sm font-medium text-glacier hover:underline">‹ Kembali ke daftar order</Link><div className="mt-2 flex flex-wrap items-center gap-3"><span className="h-7 w-1 rounded bg-blaze" /><h1 className="font-display text-[36px] font-bold text-spruce">{order.order_number}</h1><StatusBadge {...statusMap[order.status]} /></div></div><div className="grid gap-4 md:grid-cols-2"><div className="rounded border border-line bg-snow p-5"><h2 className="font-semibold text-spruce">Pelanggan</h2><p className="mt-3 font-semibold">{order.customer_name}</p><p className="text-sm text-slate">{order.customer_email}</p></div><div className="rounded border border-line bg-snow p-5"><h2 className="font-semibold text-spruce">Ringkasan</h2><p className="mt-3 text-sm text-slate">Dibuat {dateFormat.format(new Date(order.created_at))}</p><p className="mt-1 text-xl font-bold text-spruce">{formatRupiah(order.total_amount)}</p></div></div><div className="overflow-x-auto rounded border border-line bg-snow"><table className="w-full text-left text-sm"><thead className="border-b border-line bg-mist"><tr><th className="px-4 py-3">Produk</th><th className="px-4 py-3 text-right">Harga</th><th className="px-4 py-3 text-right">Qty</th><th className="px-4 py-3 text-right">Subtotal</th></tr></thead><tbody className="divide-y divide-line">{order.items.map((item) => <tr key={item.id}><td className="px-4 py-3"><span>{item.product_name}</span>{item.product_id === null ? <small className="mt-1 block text-slate">Produk sudah dihapus</small> : null}</td><td className="px-4 py-3 text-right">{formatRupiah(item.price)}</td><td className="px-4 py-3 text-right">{item.quantity}</td><td className="px-4 py-3 text-right font-semibold">{formatRupiah(item.subtotal)}</td></tr>)}</tbody></table></div></section>;
}
