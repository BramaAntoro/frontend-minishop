'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  deleteAdminProduct,
  getAdminProducts,
  getCategories,
} from '@/lib/adminProducts';
import { formatRupiah } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import { ApiError } from '@/types/auth';
import type {
  Category,
  PaginationMeta,
  Product,
  ProductSortField,
  ProductStatusFilter,
  SortDirection,
} from '@/types/product';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { Spinner } from '@/components/ui/Spinner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ProductThumbnail } from '@/components/admin/ProductThumbnail';
import { PRODUCTS_RETURN_STORAGE_KEY } from '@/components/admin/ProductForm';

const VALID_STATUS: ProductStatusFilter[] = ['active', 'trashed', 'all'];
const VALID_SORT: ProductSortField[] = ['name', 'price', 'stock', 'created_at'];
const VALID_DIRECTION: SortDirection[] = ['asc', 'desc'];
const VALID_LIMITS = [10, 25, 50];

function parseQuery(searchParams: URLSearchParams) {
  const search = searchParams.get('search') ?? '';
  const category_id = searchParams.get('category_id') ?? '';

  const rawStatus = searchParams.get('status') as ProductStatusFilter | null;
  const status: ProductStatusFilter =
    rawStatus && VALID_STATUS.includes(rawStatus) ? rawStatus : 'active';

  const rawPage = Number(searchParams.get('page') ?? '1');
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  const rawLimit = Number(searchParams.get('limit') ?? '10');
  const limit = VALID_LIMITS.includes(rawLimit) ? rawLimit : 10;

  const rawSort = searchParams.get('sort') as ProductSortField | null;
  const sort: ProductSortField =
    rawSort && VALID_SORT.includes(rawSort) ? rawSort : 'created_at';

  const rawDirection = searchParams.get('direction') as SortDirection | null;
  const direction: SortDirection =
    rawDirection && VALID_DIRECTION.includes(rawDirection) ? rawDirection : 'desc';

  return { search, category_id, status, page, limit, sort, direction };
}

function AdminProductsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const query = useMemo(() => parseQuery(searchParams), [searchParams]);

  const [searchInput, setSearchInput] = useState(query.search);
  const [prevQuerySearch, setPrevQuerySearch] = useState(query.search);
  if (prevQuerySearch !== query.search) {
    setPrevQuerySearch(query.search);
    setSearchInput(query.search);
  }
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    current_page: 1,
    limit: 10,
    total: 0,
    last_page: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const requestIdRef = useRef(0);

  // Simpan query daftar agar create/edit kembali ke filter yang sama
  useEffect(() => {
    const qs = searchParams.toString();
    const fullPath = qs ? `/admin/products?${qs}` : '/admin/products';
    try {
      window.sessionStorage.setItem(PRODUCTS_RETURN_STORAGE_KEY, fullPath);
    } catch {
      // Abaikan jika sessionStorage tidak tersedia
    }
  }, [searchParams]);

  const updateUrlParams = useCallback(
    (updates: Partial<Record<string, string | number | null>>) => {
      const nextParams = new URLSearchParams(searchParams.toString());

      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === undefined || value === '') {
          nextParams.delete(key);
        } else {
          nextParams.set(key, String(value));
        }
      }

      const qs = nextParams.toString();
      router.replace(qs ? `/admin/products?${qs}` : '/admin/products');
    },
    [router, searchParams],
  );

  // Debounce search 400 ms
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === query.search) {
      return;
    }

    const timer = window.setTimeout(() => {
      updateUrlParams({
        search: trimmed || null,
        page: 1,
      });
    }, 400);

    return () => {
      window.clearTimeout(timer);
    };
  }, [query.search, searchInput, updateUrlParams]);

  // Muat daftar kategori untuk filter
  useEffect(() => {
    const controller = new AbortController();
    getCategories(controller.signal)
      .then((list) => setCategories(list))
      .catch(() => {
        // Filter kategori tetap aman jika gagal dimuat
      });
    return () => controller.abort();
  }, []);

  // Muat daftar produk admin dengan AbortController + requestId guard
  useEffect(() => {
    const controller = new AbortController();
    const currentRequestId = ++requestIdRef.current;

    const load = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const res = await getAdminProducts(query, controller.signal);
        if (controller.signal.aborted || currentRequestId !== requestIdRef.current) {
          return;
        }

        if (res.data.length === 0 && res.meta.total > 0 && query.page > 1) {
          const targetPage = Math.max(1, Math.min(query.page - 1, res.meta.last_page || 1));
          updateUrlParams({ page: targetPage });
          return;
        }

        setProducts(res.data);
        setMeta(res.meta);
        setIsLoading(false);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        if (controller.signal.aborted || currentRequestId !== requestIdRef.current) {
          return;
        }

        setError(
          err instanceof ApiError
            ? err.message
            : 'Gagal memuat daftar produk. Periksa koneksi, lalu coba lagi.',
        );
        setIsLoading(false);
      }
    };

    void load();

    return () => {
      controller.abort();
    };
  }, [query, reloadTick, updateUrlParams]);

  const handleSort = (sortKey: string) => {
    const field = sortKey as ProductSortField;
    const nextDirection: SortDirection =
      query.sort === field && query.direction === 'asc' ? 'desc' : 'asc';
    updateUrlParams({
      sort: field,
      direction: nextDirection,
      page: 1,
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);

    try {
      await deleteAdminProduct(deleteTarget.id);
      showToast(`Produk "${deleteTarget.name}" berhasil dihapus.`, 'success');
      setDeleteTarget(null);
      setReloadTick((prev) => prev + 1);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        showToast('Produk sudah dihapus sebelumnya.', 'info');
        setDeleteTarget(null);
        setReloadTick((prev) => prev + 1);
      } else {
        showToast(
          err instanceof ApiError ? err.message : 'Gagal menghapus produk.',
          'error',
        );
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const renderStockCell = (product: Product) => {
    if (product.stock === 0) {
      return <StatusBadge variant="danger" label="Habis" />;
    }
    if (product.stock <= 5) {
      return <StatusBadge variant="warning" label={`Sisa ${product.stock}`} />;
    }
    return <span className="tabular-nums text-spruce">{product.stock}</span>;
  };

  const renderStatusCell = (product: Product) => {
    if (product.deleted_at) {
      return <StatusBadge variant="danger" label="Dihapus" />;
    }
    return <StatusBadge variant="success" label="Aktif" />;
  };

  const columns: DataTableColumn<Product>[] = [
    {
      key: 'image',
      header: 'Gambar',
      render: (row) => <ProductThumbnail src={row.image_url} alt={row.name} />,
    },
    {
      key: 'name',
      header: 'Nama',
      sortKey: 'name',
      render: (row) => (
        <div className="min-w-[160px]">
          <div className="font-medium text-spruce">{row.name}</div>
          <div className="text-xs text-slate">{row.slug}</div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Kategori',
      render: (row) => <span className="text-slate">{row.category?.name ?? '-'}</span>,
    },
    {
      key: 'price',
      header: 'Harga',
      sortKey: 'price',
      align: 'right',
      render: (row) => <span className="font-medium text-spruce">{formatRupiah(row.price)}</span>,
    },
    {
      key: 'stock',
      header: 'Stok',
      sortKey: 'stock',
      align: 'right',
      render: renderStockCell,
    },
    {
      key: 'status',
      header: 'Status',
      render: renderStatusCell,
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (row) => {
        if (row.deleted_at) {
          return <span className="text-xs text-slate">—</span>;
        }
        return (
          <div className="inline-flex items-center justify-end gap-2">
            <Link
              href={`/admin/products/${row.id}/edit`}
              className="inline-flex h-8 items-center rounded-[6px] border border-stone bg-snow px-3 text-xs font-semibold text-spruce transition-colors hover:bg-mist/50"
            >
              Edit
            </Link>
            <button
              type="button"
              onClick={() => setDeleteTarget(row)}
              className="inline-flex h-8 items-center rounded-[6px] border border-danger/40 bg-snow px-3 text-xs font-semibold text-danger transition-colors hover:bg-danger-soft"
            >
              Hapus
            </button>
          </div>
        );
      },
    },
  ];

  const hasActiveFilter = Boolean(
    query.search || query.category_id || query.status !== 'active',
  );

  return (
    <section className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="h-7 w-1 rounded-[2px] bg-blaze" aria-hidden="true" />
          <h1 className="font-display text-[36px] leading-[40px] font-bold text-spruce">
            Produk
          </h1>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex h-10 items-center justify-center rounded-[6px] bg-spruce px-4 text-sm font-semibold text-snow transition-colors hover:bg-spruce-hover"
        >
          Tambah Produk
        </Link>
      </div>

      {/* Toolbar filter */}
      <div className="grid gap-3 rounded-[6px] border border-line bg-snow p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="sm:col-span-2 lg:col-span-2">
          <label htmlFor="product-search" className="mb-1 block text-xs font-medium text-slate">
            Cari nama produk
          </label>
          <div className="relative">
            <input
              id="product-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Ketik nama produk..."
              className="h-10 w-full rounded-[6px] border border-stone bg-snow px-3 text-sm text-spruce placeholder:text-stone"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-category" className="mb-1 block text-xs font-medium text-slate">
            Kategori
          </label>
          <select
            id="filter-category"
            value={query.category_id}
            onChange={(e) =>
              updateUrlParams({
                category_id: e.target.value || null,
                page: 1,
              })
            }
            className="h-10 w-full rounded-[6px] border border-stone bg-snow px-3 text-sm text-spruce"
          >
            <option value="">Semua kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={String(cat.id)}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-status" className="mb-1 block text-xs font-medium text-slate">
            Status
          </label>
          <select
            id="filter-status"
            value={query.status}
            onChange={(e) =>
              updateUrlParams({
                status: e.target.value,
                page: 1,
              })
            }
            className="h-10 w-full rounded-[6px] border border-stone bg-snow px-3 text-sm text-spruce"
          >
            <option value="active">Aktif</option>
            <option value="trashed">Dihapus</option>
            <option value="all">Semua</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="filter-sort" className="mb-1 block text-xs font-medium text-slate">
              Urutkan
            </label>
            <select
              id="filter-sort"
              value={`${query.sort}:${query.direction}`}
              onChange={(e) => {
                const [sort, direction] = e.target.value.split(':') as [
                  ProductSortField,
                  SortDirection,
                ];
                updateUrlParams({ sort, direction, page: 1 });
              }}
              className="h-10 w-full rounded-[6px] border border-stone bg-snow px-2 text-sm text-spruce"
            >
              <option value="created_at:desc">Terbaru</option>
              <option value="created_at:asc">Terlama</option>
              <option value="name:asc">Nama A–Z</option>
              <option value="name:desc">Nama Z–A</option>
              <option value="price:asc">Harga terendah</option>
              <option value="price:desc">Harga tertinggi</option>
              <option value="stock:asc">Stok tersedikit</option>
              <option value="stock:desc">Stok terbanyak</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-limit" className="mb-1 block text-xs font-medium text-slate">
              Per halaman
            </label>
            <select
              id="filter-limit"
              value={String(query.limit)}
              onChange={(e) =>
                updateUrlParams({
                  limit: Number(e.target.value),
                  page: 1,
                })
              }
              className="h-10 w-full rounded-[6px] border border-stone bg-snow px-2 text-sm text-spruce"
            >
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabel / Kartu Mobile */}
      <DataTable
        columns={columns}
        data={products}
        rowKey={(row) => row.id}
        sort={query.sort}
        direction={query.direction}
        onSort={handleSort}
        isLoading={isLoading}
        error={error}
        onRetry={() => setReloadTick((prev) => prev + 1)}
        emptyTitle={hasActiveFilter ? 'Tidak ada hasil untuk filter ini' : 'Belum ada produk'}
        emptyDescription={
          hasActiveFilter
            ? 'Ubah kata kunci pencarian atau pilih filter lain.'
            : 'Klik Tambah Produk untuk membuat produk pertama.'
        }
        renderMobileCard={(row) => (
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <ProductThumbnail src={row.image_url} alt={row.name} sizeClass="h-14 w-14" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="truncate font-semibold text-spruce">{row.name}</p>
                  {renderStatusCell(row)}
                </div>
                <p className="text-xs text-slate">{row.category?.name ?? '-'}</p>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold tabular-nums text-spruce">
                    {formatRupiah(row.price)}
                  </span>
                  <span className="text-xs text-slate">Stok: {renderStockCell(row)}</span>
                </div>
              </div>
            </div>

            {!row.deleted_at ? (
              <div className="flex items-center justify-end gap-2 border-t border-line pt-3">
                <Link
                  href={`/admin/products/${row.id}/edit`}
                  className="inline-flex h-10 items-center rounded-[6px] border border-stone bg-snow px-4 text-sm font-semibold text-spruce"
                >
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(row)}
                  className="inline-flex h-10 items-center rounded-[6px] border border-danger/40 bg-snow px-4 text-sm font-semibold text-danger"
                >
                  Hapus
                </button>
              </div>
            ) : null}
          </div>
        )}
      />

      {/* Pagination */}
      {!isLoading && !error && meta.total > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-line bg-snow px-4 py-3 text-sm">
          <span className="text-slate tabular-nums">{meta.total} produk</span>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={meta.current_page <= 1}
              onClick={() => updateUrlParams({ page: meta.current_page - 1 })}
              className="inline-flex h-9 items-center rounded-[6px] border border-stone bg-snow px-3 text-sm font-semibold text-spruce transition-colors hover:bg-mist/50 disabled:cursor-not-allowed disabled:bg-mist disabled:text-slate"
            >
              Sebelumnya
            </button>
            <span className="tabular-nums text-spruce">
              Halaman {meta.current_page} dari {meta.last_page}
            </span>
            <button
              type="button"
              disabled={meta.current_page >= meta.last_page}
              onClick={() => updateUrlParams({ page: meta.current_page + 1 })}
              className="inline-flex h-9 items-center rounded-[6px] border border-stone bg-snow px-3 text-sm font-semibold text-spruce transition-colors hover:bg-mist/50 disabled:cursor-not-allowed disabled:bg-mist disabled:text-slate"
            >
              Berikutnya
            </button>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus produk"
        description={`Hapus produk ${deleteTarget?.name ?? ''}? Produk akan hilang dari katalog, riwayat order tetap tersimpan.`}
        confirmLabel="Hapus"
        cancelLabel="Batal"
        confirmVariant="danger"
        isLoading={isDeleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[240px] items-center justify-center">
          <Spinner className="h-5 w-5 text-spruce" label="Memuat daftar produk..." />
        </div>
      }
    >
      <AdminProductsContent />
    </Suspense>
  );
}
