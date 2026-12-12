'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createAdminCategory, updateAdminCategory } from '@/lib/adminCategories';
import { ApiError } from '@/types/auth';
import type { Category } from '@/types/product';
import { useToast } from '@/context/ToastContext';
import { FormError } from '@/components/ui/FormError';
import { FormField } from '@/components/ui/FormField';
import { Spinner } from '@/components/ui/Spinner';

export const CATEGORIES_RETURN_STORAGE_KEY = 'minishop_admin_categories_return_to';

function returnUrl(): string {
  if (typeof window === 'undefined') return '/admin/categories';
  return window.sessionStorage.getItem(CATEGORIES_RETURN_STORAGE_KEY) || '/admin/categories';
}

export function CategoryForm({ initialCategory }: { initialCategory?: Category }) {
  const router = useRouter();
  const { showToast } = useToast();
  const initialName = initialCategory?.name ?? '';
  const [name, setName] = useState(initialName);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);
  const isEdit = Boolean(initialCategory);
  const dirty = name !== initialName;
  const disabled = isSaving || (isEdit && !dirty);

  useEffect(() => {
    if (errors.name) nameRef.current?.focus();
  }, [errors.name]);

  const title = useMemo(() => (isEdit ? 'Edit kategori' : 'Tambah kategori'), [isEdit]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (disabled) return;
    const trimmed = name.trim();
    const nextErrors: Record<string, string> = {};
    if (!trimmed) nextErrors.name = 'Nama kategori wajib diisi.';
    else if (trimmed.length > 100) nextErrors.name = 'Nama kategori maksimal 100 karakter.';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setGeneralError(null);
    setIsSaving(true);
    try {
      if (initialCategory) await updateAdminCategory(initialCategory.id, { name: trimmed });
      else await createAdminCategory({ name: trimmed });
      showToast(isEdit ? 'Kategori berhasil diperbarui.' : 'Kategori berhasil dibuat.', 'success');
      router.push(returnUrl());
    } catch (error) {
      if (error instanceof ApiError && error.status === 422 && error.errors) {
        const mapped: Record<string, string> = {};
        for (const [key, messages] of Object.entries(error.errors)) mapped[key] = messages[0] ?? '';
        setErrors(mapped);
        return;
      }
      if (error instanceof ApiError && error.status === 404) {
        setGeneralError('Kategori tidak ditemukan.');
      } else {
        setGeneralError(error instanceof ApiError ? error.message : 'Gagal menyimpan kategori.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <Link href={returnUrl()} className="text-sm font-medium text-glacier hover:underline">‹ Kembali ke daftar kategori</Link>
        <div className="mt-2 flex items-center gap-3"><span className="h-7 w-1 rounded bg-blaze" /><h1 className="font-display text-[36px] font-bold text-spruce">{title}</h1></div>
      </div>
      <form onSubmit={submit} noValidate className="max-w-xl space-y-5 rounded-[6px] border border-line bg-snow p-5 sm:p-6">
        {generalError ? <FormError message={generalError} variant="banner" /> : null}
        {initialCategory ? <p className="text-sm text-slate">Slug: <span className="font-mono text-spruce">{initialCategory.slug}</span></p> : null}
        <FormField id="name" label="Nama" required hint={`${name.length} / 100 karakter`} error={errors.name}>
          {(props) => <input {...props} ref={(element) => { nameRef.current = element; }} value={name} maxLength={100} onChange={(event) => setName(event.target.value)} disabled={isSaving} className="h-11 w-full rounded-[6px] border border-stone bg-snow px-3.5 text-base text-spruce" />}
        </FormField>
        <div className="flex gap-3 border-t border-line pt-4">
          <button type="submit" disabled={disabled} className="inline-flex h-11 items-center gap-2 rounded-[6px] bg-spruce px-5 text-sm font-semibold text-snow disabled:cursor-not-allowed disabled:bg-mist disabled:text-slate">{isSaving ? <Spinner className="h-4 w-4" /> : null}{isSaving ? 'Menyimpan...' : 'Simpan'}</button>
          <Link href={returnUrl()} className="inline-flex h-11 items-center rounded-[6px] border border-stone px-5 text-sm font-semibold text-spruce">Batal</Link>
        </div>
      </form>
    </section>
  );
}
