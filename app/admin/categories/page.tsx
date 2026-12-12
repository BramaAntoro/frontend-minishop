'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { deleteAdminCategory, getAdminCategories, type DeleteCategoryResult } from '@/lib/adminCategories';
import { ApiError } from '@/types/auth';
import type { Category } from '@/types/product';
import { useToast } from '@/context/ToastContext';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { Spinner } from '@/components/ui/Spinner';
import { CATEGORIES_RETURN_STORAGE_KEY } from '@/components/admin/CategoryForm';

function parseQuery(params: URLSearchParams) {
  const pageValue = Number(params.get('page') ?? 1);
  const limitValue = Number(params.get('limit') ?? 10);
  const sort = params.get('sort') === 'created_at' ? 'created_at' : 'name';
  const direction = params.get('direction') === 'desc' ? 'desc' : 'asc';
  return {
    search: params.get('search') ?? '',
    page: Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1,
    limit: [10, 25, 50].includes(limitValue) ? limitValue : 10,
    sort: sort as 'name' | 'created_at',
    direction: direction as 'asc' | 'desc',
  };
}

function formatDate(value?: string): string {
  if (!value) return '-';
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(value));
}

function CategoriesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = useMemo(() => parseQuery(searchParams), [searchParams]);
  const { showToast } = useToast();
  const [searchInput, setSearchInput] = useState(query.search);
  const [previousSearch, setPreviousSearch] = useState(query.search);
  if (previousSearch !== query.search) {
    setPreviousSearch(query.search);
    setSearchInput(query.search);
  }
  const [categories, setCategories] = useState<Category[]>([]);
  const [meta, setMeta] = useState({ current_page: 1, limit: 10, total: 0, last_page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const requestId = useRef(0);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<Category | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [trashedCount, setTrashedCount] = useState(0);

  useEffect(() => {
    const qs = searchParams.toString();
    window.sessionStorage.setItem(CATEGORIES_RETURN_STORAGE_KEY, qs ? `/admin/categories?${qs}` : '/admin/categories');
  }, [query.search, searchParams]);

  const updateUrl = useCallback((updates: Record<string, string | number | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => value === null || value === '' ? next.delete(key) : next.set(key, String(value)));
    const qs = next.toString();
    router.replace(qs ? `/admin/categories?${qs}` : '/admin/categories');
  }, [router, searchParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchInput.trim() !== query.search) updateUrl({ search: searchInput.trim() || null, page: 1 });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [query.search, searchInput, updateUrl]);

  useEffect(() => {
    const controller = new AbortController();
    const current = ++requestId.current;
    getAdminCategories(query, controller.signal).then((response) => {
      if (controller.signal.aborted || current !== requestId.current) return;
      if (!response.data.length && response.meta.total > 0 && query.page > 1) { updateUrl({ page: Math.max(1, query.page - 1) }); return; }
      setCategories(response.data); setMeta(response.meta); setError(null); setLoading(false);
    }).catch((reason) => {
      if (reason instanceof DOMException && reason.name === 'AbortError') return;
      if (controller.signal.aborted || current !== requestId.current) return;
      setError(reason instanceof ApiError ? reason.message : 'Gagal memuat kategori.'); setLoading(false);
    });
    return () => controller.abort();
  }, [query, reload, updateUrl]);

  const handleDeleteResult = (result: DeleteCategoryResult, category: Category) => {
    if (result.type === 'success') { showToast(`Kategori "${category.name}" berhasil dihapus.`, 'success'); setReload((value) => value + 1); return; }
    if (result.type === 'not_found') { showToast('Kategori sudah dihapus sebelumnya.', 'info'); setReload((value) => value + 1); return; }
    if (result.type === 'blocked') { showToast(result.message, 'error'); return; }
    setTrashedCount(result.trashed_products_count); setConfirmTarget(category);
  };

  const remove = async (category: Category, confirm = false) => {
    if (isDeleting) return;
    setIsDeleting(true);
    try { const result = await deleteAdminCategory(category.id, confirm); if (!confirm) setDeleteTarget(null); else setConfirmTarget(null); handleDeleteResult(result, category); }
    catch (reason) { showToast(reason instanceof ApiError ? reason.message : 'Gagal menghapus kategori.', 'error'); }
    finally { setIsDeleting(false); }
  };

  const sort = (key: string) => updateUrl({ sort: key, direction: query.sort === key && query.direction === 'asc' ? 'desc' : 'asc', page: 1 });
  const columns: DataTableColumn<Category>[] = [
    { key: 'name', header: 'Nama', sortKey: 'name', render: (row) => <span className="font-semibold text-spruce">{row.name}</span> },
    { key: 'slug', header: 'Slug', render: (row) => <span className="font-mono text-xs text-slate">{row.slug}</span> },
    { key: 'products_count', header: 'Produk aktif', render: (row) => <span>{row.products_count ?? 0}</span> },
    { key: 'created_at', header: 'Dibuat', sortKey: 'created_at', render: (row) => <span>{formatDate(row.created_at)}</span> },
    { key: 'actions', header: 'Aksi', render: (row) => <div className="flex gap-3"><Link href={`/admin/categories/${row.id}/edit`} className="text-sm font-semibold text-glacier hover:underline">Edit</Link><button type="button" onClick={() => setDeleteTarget(row)} className="text-sm font-semibold text-danger hover:underline">Hapus</button></div> },
  ];
  const mobile = (row: Category) => <div className="space-y-2"><div className="flex justify-between"><span className="font-semibold text-spruce">{row.name}</span><span className="text-sm text-slate">{row.products_count ?? 0} produk</span></div><p className="font-mono text-xs text-slate">{row.slug}</p><p className="text-xs text-slate">Dibuat {formatDate(row.created_at)}</p><div className="flex gap-4 pt-1"><Link href={`/admin/categories/${row.id}/edit`} className="text-sm font-semibold text-glacier">Edit</Link><button type="button" onClick={() => setDeleteTarget(row)} className="text-sm font-semibold text-danger">Hapus</button></div></div>;

  return <section className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><div className="flex items-center gap-3"><span className="h-7 w-1 rounded bg-blaze" /><h1 className="font-display text-[36px] font-bold text-spruce">Kategori</h1></div><p className="mt-2 text-sm text-slate">Kelola kategori produk.</p></div><Link href="/admin/categories/new" className="inline-flex h-10 items-center rounded bg-spruce px-4 text-sm font-semibold text-snow">Tambah Kategori</Link></div>
    <div className="flex flex-wrap items-end gap-3 rounded border border-line bg-snow p-4"><label className="min-w-[220px] flex-1 text-sm font-semibold text-spruce">Cari nama<input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Cari kategori..." className="mt-1 h-10 w-full rounded border border-stone px-3 font-normal" /></label><label className="text-sm font-semibold text-spruce">Per halaman<select value={query.limit} onChange={(e) => updateUrl({ limit: Number(e.target.value), page: 1 })} className="mt-1 h-10 rounded border border-stone px-3 font-normal"><option value="10">10</option><option value="25">25</option><option value="50">50</option></select></label></div>
    <DataTable columns={columns} data={categories} rowKey={(row) => row.id} renderMobileCard={mobile} sort={query.sort} direction={query.direction} onSort={sort} isLoading={loading} error={error} onRetry={() => setReload((value) => value + 1)} emptyTitle={query.search ? 'Tidak ada hasil' : 'Belum ada kategori'} emptyDescription={query.search ? 'Coba kata kunci lain.' : undefined} />
    {!loading && !error && meta.total > 0 ? <div className="flex items-center justify-between text-sm"><span>{meta.total} kategori</span><div className="flex items-center gap-3"><button disabled={meta.current_page <= 1} onClick={() => updateUrl({ page: meta.current_page - 1 })} className="rounded border border-stone px-3 py-2 disabled:opacity-50">Sebelumnya</button><span>Halaman {meta.current_page} dari {meta.last_page}</span><button disabled={meta.current_page >= meta.last_page} onClick={() => updateUrl({ page: meta.current_page + 1 })} className="rounded border border-stone px-3 py-2 disabled:opacity-50">Berikutnya</button></div></div> : null}
    <ConfirmDialog open={Boolean(deleteTarget)} title="Hapus kategori" description={`Hapus kategori ${deleteTarget?.name ?? ''}?`} isLoading={isDeleting} onConfirm={() => deleteTarget && void remove(deleteTarget)} onCancel={() => !isDeleting && setDeleteTarget(null)} />
    <ConfirmDialog open={Boolean(confirmTarget)} title="Hapus permanen produk" description={`Kategori ini masih dipakai ${trashedCount} produk yang sudah dihapus. Jika dilanjutkan, produk tersebut akan dihapus PERMANEN.`} confirmLabel="Hapus Permanen" confirmVariant="danger" isLoading={isDeleting} onConfirm={() => confirmTarget && void remove(confirmTarget, true)} onCancel={() => !isDeleting && setConfirmTarget(null)} />
  </section>;
}

export default function AdminCategoriesPage() { return <Suspense fallback={<div className="flex min-h-[240px] items-center justify-center"><Spinner className="h-5 w-5" label="Memuat kategori..." /></div>}><CategoriesContent /></Suspense>; }
