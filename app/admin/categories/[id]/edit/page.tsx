'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { getAdminCategory } from '@/lib/adminCategories';
import { ApiError } from '@/types/auth';
import type { Category } from '@/types/product';
import { CategoryForm } from '@/components/admin/CategoryForm';
import { FormError } from '@/components/ui/FormError';
import { Spinner } from '@/components/ui/Spinner';

export default function EditCategoryPage() {
  const { id } = useParams<{ id: string }>();
  const [category, setCategory] = useState<Category | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error' | 'not_found'>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    getAdminCategory(id, controller.signal).then((data) => { if (!controller.signal.aborted) { setCategory(data); setState('ready'); } }).catch((reason) => {
      if (reason instanceof DOMException && reason.name === 'AbortError') return;
      if (reason instanceof ApiError && reason.status === 404) setState('not_found');
      else { setError(reason instanceof ApiError ? reason.message : 'Gagal memuat kategori.'); setState('error'); }
    });
    return () => controller.abort();
  }, [id]);

  if (state === 'loading') return <div className="flex min-h-[240px] items-center justify-center"><Spinner className="h-5 w-5" label="Memuat kategori..." /></div>;
  if (state === 'not_found') return <div className="max-w-lg rounded border border-line bg-snow p-6"><h1 className="font-display text-2xl font-bold text-spruce">Kategori tidak ditemukan</h1><Link href="/admin/categories" className="mt-5 inline-flex h-10 items-center rounded bg-spruce px-4 text-sm font-semibold text-snow">Kembali ke daftar</Link></div>;
  if (state === 'error') return <div className="max-w-lg"><FormError message={error} variant="banner" /></div>;
  return category ? <CategoryForm initialCategory={category} /> : null;
}
