'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { getAdminProduct, getCategories } from '@/lib/adminProducts';
import { ApiError } from '@/types/auth';
import type { Category, Product } from '@/types/product';
import { FormError } from '@/components/ui/FormError';
import { Spinner } from '@/components/ui/Spinner';
import { ProductForm, getProductsReturnUrl } from '@/components/admin/ProductForm';

export default function AdminEditProductPage() {
  const params = useParams<{ id: string }>();
  const productId = params?.id;

  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!productId) return;

    const controller = new AbortController();
    const load = async () => {
      setIsLoading(true);
      setNotFound(false);
      setError(null);

      try {
        const [productData, categoryList] = await Promise.all([
          getAdminProduct(productId, controller.signal),
          getCategories(controller.signal),
        ]);

        if (!controller.signal.aborted) {
          setProduct(productData);
          setCategories(categoryList);
          setIsLoading(false);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (controller.signal.aborted) return;

        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
          setIsLoading(false);
          return;
        }

        setError(
          err instanceof ApiError
            ? err.message
            : 'Gagal memuat data produk. Periksa koneksi, lalu coba lagi.',
        );
        setIsLoading(false);
      }
    };

    void load();
    return () => controller.abort();
  }, [productId, reloadTick]);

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
            Edit produk
          </h1>
        </div>
      </div>

      {isLoading ? (
        <div className="flex min-h-[240px] items-center justify-center rounded-[6px] border border-line bg-snow p-6">
          <Spinner className="h-5 w-5 text-spruce" label="Memuat data produk..." />
        </div>
      ) : notFound ? (
        <div className="max-w-lg rounded-[6px] border border-line bg-snow p-6">
          <h2 className="font-display text-[22px] leading-[26px] font-bold text-spruce">
            Produk tidak ditemukan atau sudah dihapus
          </h2>
          <p className="mt-2 text-sm text-slate">
            Produk dengan ID ini tidak tersedia atau telah dihapus dari katalog.
          </p>
          <Link
            href={getProductsReturnUrl()}
            className="mt-5 inline-flex h-10 items-center justify-center rounded-[6px] bg-spruce px-4 text-sm font-semibold text-snow hover:bg-spruce-hover"
          >
            Kembali ke daftar
          </Link>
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
      ) : product ? (
        <ProductForm categories={categories} initialProduct={product} />
      ) : null}
    </section>
  );
}
