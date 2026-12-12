'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getCategories } from '@/lib/adminProducts';
import { ApiError } from '@/types/auth';
import type { Category } from '@/types/product';
import { FormError } from '@/components/ui/FormError';
import { Spinner } from '@/components/ui/Spinner';
import { ProductForm, getProductsReturnUrl } from '@/components/admin/ProductForm';

export default function AdminNewProductPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await getCategories(controller.signal);
        if (!controller.signal.aborted) {
          setCategories(data);
          setIsLoading(false);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Gagal memuat kategori. Periksa koneksi, lalu coba lagi.',
          );
          setIsLoading(false);
        }
      }
    };
    void load();
    return () => controller.abort();
  }, [reloadTick]);

  return (
    <section className="space-y-6">
      <div>
        <Link
          href={getProductsReturnUrl()}
          className="inline-flex items-center gap-1 text-sm font-medium text-glacier hover:underline"
        >
          <span aria-hidden="true">‹</span>
          <span>Kembali ke daftar produk</span>
        </Link>
        <div className="mt-2 flex items-center gap-3">
          <span className="h-7 w-1 rounded-[2px] bg-blaze" aria-hidden="true" />
          <h1 className="font-display text-[36px] leading-[40px] font-bold text-spruce">
            Tambah produk
          </h1>
        </div>
      </div>

      {isLoading ? (
        <div className="flex min-h-[240px] items-center justify-center rounded-[6px] border border-line bg-snow p-6">
          <Spinner className="h-5 w-5 text-spruce" label="Memuat form produk..." />
        </div>
      ) : error ? (
        <div className="max-w-lg rounded-[6px] border border-line bg-snow p-6">
          <FormError message={error} variant="banner" />
          <button
            type="button"
            onClick={() => setReloadTick((prev) => prev + 1)}
            className="mt-4 inline-flex h-10 items-center justify-center rounded-[6px] bg-spruce px-4 text-sm font-semibold text-snow hover:bg-spruce-hover"
          >
            Coba lagi
          </button>
        </div>
      ) : (
        <ProductForm categories={categories} />
      )}
    </section>
  );
}
