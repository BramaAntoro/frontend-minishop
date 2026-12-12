'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createAdminProduct, updateAdminProduct } from '@/lib/adminProducts';
import { formatRupiah } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import { ApiError, type ValidationErrors } from '@/types/auth';
import type { Category, Product, ProductPayload } from '@/types/product';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FormError } from '@/components/ui/FormError';
import { FormField } from '@/components/ui/FormField';
import { Spinner } from '@/components/ui/Spinner';

export const PRODUCTS_RETURN_STORAGE_KEY = 'minishop_admin_products_return_to';

export function getProductsReturnUrl(): string {
  if (typeof window === 'undefined') {
    return '/admin/products';
  }
  try {
    const saved = window.sessionStorage.getItem(PRODUCTS_RETURN_STORAGE_KEY);
    if (saved && (saved === '/admin/products' || saved.startsWith('/admin/products?'))) {
      return saved;
    }
  } catch {
    // Abaikan jika sessionStorage tidak tersedia
  }
  return '/admin/products';
}

interface ProductFormProps {
  categories: Category[];
  initialProduct?: Product;
}

function normalizePriceForInput(price: string | undefined): string {
  if (!price) return '';
  return price.replace(/\.00$/, '');
}

function normalizePriceValue(value: string): string {
  const withoutCurrency = value.replace(/^Rp\s*/i, '').replace(/\./g, '').replace(',', '.');
  const sanitized = withoutCurrency.replace(/[^\d.]/g, '');
  const [integerPart = '', decimalPart] = sanitized.split('.');
  if (decimalPart === undefined) return integerPart;

  return `${integerPart || '0'}.${decimalPart.slice(0, 2)}`;
}

function displayPriceValue(value: string): string {
  if (value.endsWith('.')) {
    return `${formatRupiah(value.slice(0, -1))},`;
  }

  return formatRupiah(value);
}

const FIELD_ORDER = ['category_id', 'name', 'description', 'price', 'stock', 'image', 'image_url'] as const;

export function ProductForm({ categories, initialProduct }: ProductFormProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const isEdit = Boolean(initialProduct);

  const initialValues = useMemo(
    () => ({
      category_id: initialProduct ? String(initialProduct.category_id) : '',
      name: initialProduct?.name ?? '',
      description: initialProduct?.description ?? '',
      price: normalizePriceForInput(initialProduct?.price),
      stock: initialProduct !== undefined ? String(initialProduct.stock) : '',
      image_url: initialProduct?.image_url ?? '',
    }),
    [initialProduct],
  );

  const [categoryId, setCategoryId] = useState(initialValues.category_id);
  const [name, setName] = useState(initialValues.name);
  const [description, setDescription] = useState(initialValues.description);
  const [price, setPrice] = useState(initialValues.price);
  const [stock, setStock] = useState(initialValues.stock);
  const [imageUrl, setImageUrl] = useState(initialValues.image_url);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageMode, setImageMode] = useState<'upload' | 'url'>(initialValues.image_url ? 'url' : 'upload');

  const [failedPreviewUrl, setFailedPreviewUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);

  const isSavedRef = useRef(false);

  const isDirty = useMemo(() => {
    return (
      categoryId !== initialValues.category_id ||
      name !== initialValues.name ||
      description !== initialValues.description ||
      price !== initialValues.price ||
      stock !== initialValues.stock ||
      imageUrl !== initialValues.image_url ||
      imageFile !== null
    );
  }, [categoryId, description, imageFile, imageUrl, initialValues, name, price, stock]);

  useEffect(() => () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
  }, [imagePreviewUrl]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (isDirty && !isSubmitting && !isSavedRef.current) {
        event.preventDefault();
        event.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isDirty, isSubmitting]);

  const focusFirstError = (errorsMap: Record<string, string>) => {
    const firstKey = FIELD_ORDER.find((key) => Boolean(errorsMap[key]));
    if (!firstKey) return;
    window.requestAnimationFrame(() => {
      const el = document.getElementById(firstKey);
      el?.focus();
    });
  };

  const validateClient = (): Record<string, string> => {
    const errors: Record<string, string> = {};

    if (!categoryId) {
      errors.category_id = 'Kategori wajib dipilih.';
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      errors.name = 'Nama produk wajib diisi.';
    } else if (trimmedName.length > 150) {
      errors.name = 'Nama produk maksimal 150 karakter.';
    }

    if (description.length > 5000) {
      errors.description = 'Deskripsi maksimal 5000 karakter.';
    }

    const trimmedPrice = price.trim();
    if (!trimmedPrice) {
      errors.price = 'Harga wajib diisi.';
    } else if (!/^\d+(\.\d{1,2})?$/.test(trimmedPrice)) {
      errors.price = 'Harga harus berupa angka positif dengan maksimal 2 digit desimal.';
    } else if (Number(trimmedPrice) < 1000) {
      errors.price = 'Harga minimal Rp 1.000.';
    }

    const trimmedStock = stock.trim();
    if (!trimmedStock) {
      errors.stock = 'Stok wajib diisi.';
    } else if (!/^\d+$/.test(trimmedStock)) {
      errors.stock = 'Stok harus berupa bilangan bulat.';
    }

    const trimmedImage = imageUrl.trim();
    if (imageMode === 'url' && trimmedImage && !/^https?:\/\/\S+$/i.test(trimmedImage)) {
      errors.image_url = 'URL gambar harus diawali http:// atau https://.';
    }
    if (imageMode === 'upload' && imageFile && !['image/jpeg', 'image/png', 'image/webp'].includes(imageFile.type)) {
      errors.image = 'Format gambar harus JPG, JPEG, PNG, atau WEBP.';
    } else if (imageMode === 'upload' && imageFile && imageFile.size > 2 * 1024 * 1024) {
      errors.image = 'Ukuran gambar maksimal 2 MB.';
    }

    return errors;
  };

  const mapBackendErrors = (errors: ValidationErrors): Record<string, string> => {
    const mapped: Record<string, string> = {};
    for (const [key, messages] of Object.entries(errors)) {
      if (Array.isArray(messages) && messages.length > 0) {
        mapped[key] = messages[0];
      }
    }
    return mapped;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    if (isEdit && !isDirty) return;

    setGeneralError(null);
    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      focusFirstError(clientErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      if (isEdit && initialProduct) {
        const patchPayload: Partial<ProductPayload> = {};
        if (categoryId !== initialValues.category_id) {
          patchPayload.category_id = Number(categoryId);
        }
        if (name !== initialValues.name) {
          patchPayload.name = name.trim();
        }
        if (description !== initialValues.description) {
          patchPayload.description = description.trim() ? description.trim() : null;
        }
        if (price !== initialValues.price) {
          patchPayload.price = price.trim();
        }
        if (stock !== initialValues.stock) {
          patchPayload.stock = Number(stock.trim());
        }
        if (imageMode === 'url' && imageUrl !== initialValues.image_url) {
          patchPayload.image_url = imageUrl.trim() ? imageUrl.trim() : null;
        }
        if (imageMode === 'upload' && imageFile) {
          patchPayload.image = imageFile;
        }

        await updateAdminProduct(initialProduct.id, patchPayload);
        isSavedRef.current = true;
        showToast('Produk berhasil diperbarui.', 'success');
      } else {
        const payload: ProductPayload = {
          category_id: Number(categoryId),
          name: name.trim(),
          description: description.trim() ? description.trim() : null,
          price: price.trim(),
          stock: Number(stock.trim()),
          image_url: imageMode === 'url' && imageUrl.trim() ? imageUrl.trim() : null,
          image: imageMode === 'upload' ? imageFile : null,
        };
        await createAdminProduct(payload);
        isSavedRef.current = true;
        showToast('Produk berhasil ditambahkan.', 'success');
      }

      router.push(getProductsReturnUrl());
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 422 && error.errors) {
          const mapped = mapBackendErrors(error.errors);
          setFieldErrors(mapped);
          focusFirstError(mapped);
        } else {
          setGeneralError(error.message);
        }
      } else {
        setGeneralError('Terjadi kesalahan. Silakan coba lagi.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    if (isDirty && !isSubmitting) {
      setLeaveDialogOpen(true);
      return;
    }
    router.push(getProductsReturnUrl());
  };

  const trimmedImageUrl = imageUrl.trim();
  const previewSource = imageMode === 'upload' ? imagePreviewUrl ?? '' : trimmedImageUrl;
  const isValidPreviewUrl = Boolean(imagePreviewUrl) || /^https?:\/\/\S+$/i.test(previewSource);
  const previewFailed = isValidPreviewUrl && failedPreviewUrl === previewSource;

  const inputBaseClass = (hasError: boolean) =>
    `w-full rounded-[6px] bg-snow px-3.5 text-base text-spruce placeholder:text-stone transition-colors disabled:bg-mist disabled:text-slate ${
      hasError ? 'border-2 border-danger' : 'border border-stone'
    }`;

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,640px)_280px] lg:items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5 rounded-[6px] border border-line bg-snow p-5 sm:p-6"
        >
          {generalError ? (
            <FormError id="product-form-error" message={generalError} variant="banner" />
          ) : null}

          {isEdit && initialProduct ? (
            <div className="rounded-[6px] border border-line bg-fog px-3.5 py-2.5 text-sm">
              <span className="font-medium text-slate">Slug: </span>
              <span className="font-mono text-spruce">{initialProduct.slug}</span>
            </div>
          ) : null}

          <FormField
            id="category_id"
            label="Kategori"
            required
            error={fieldErrors.category_id}
          >
            {(props) => (
              <select
                {...props}
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                disabled={isSubmitting}
                className={`h-11 ${inputBaseClass(Boolean(fieldErrors.category_id))}`}
              >
                <option value="">Pilih kategori</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <FormField
            id="name"
            label="Nama produk"
            required
            hint={`${name.length} / 150 karakter`}
            error={fieldErrors.name}
          >
            {(props) => (
              <input
                {...props}
                type="text"
                maxLength={150}
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isSubmitting}
                placeholder="Contoh: Jaket Gunung Ultralight"
                className={`h-11 ${inputBaseClass(Boolean(fieldErrors.name))}`}
              />
            )}
          </FormField>

          <FormField
            id="description"
            label="Deskripsi"
            hint={`${description.length} / 5000 karakter`}
            error={fieldErrors.description}
          >
            {(props) => (
              <textarea
                {...props}
                rows={4}
                maxLength={5000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isSubmitting}
                placeholder="Jelaskan spesifikasi dan kegunaan produk"
                className={`py-2.5 ${inputBaseClass(Boolean(fieldErrors.description))}`}
              />
            )}
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="price"
              label="Harga (Rp)"
              required
              hint={
                /^\d+(\.\d{1,2})?$/.test(price.trim())
                  ? 'Maksimal 2 angka desimal'
                  : 'Minimal Rp 1.000 (maks. 2 desimal)'
              }
              error={fieldErrors.price}
            >
              {(props) => (
                <input
                  {...props}
                  type="text"
                  inputMode="decimal"
                  value={price ? displayPriceValue(price) : ''}
                  onChange={(e) => setPrice(normalizePriceValue(e.target.value))}
                  disabled={isSubmitting}
                  placeholder="Rp 115.000"
                  className={`h-11 tabular-nums ${inputBaseClass(Boolean(fieldErrors.price))}`}
                />
              )}
            </FormField>

            <FormField
              id="stock"
              label="Stok"
              required
              hint="Bilangan bulat minimal 0"
              error={fieldErrors.stock}
            >
              {(props) => (
                <input
                  {...props}
                  type="text"
                  inputMode="numeric"
                  value={stock}
                  onChange={(e) => setStock(e.target.value.replace(/\D/g, ''))}
                  disabled={isSubmitting}
                  placeholder="10"
                  className={`h-11 tabular-nums ${inputBaseClass(Boolean(fieldErrors.stock))}`}
                />
              )}
            </FormField>
          </div>

          <div className="space-y-3">
            <div className="flex gap-5 text-sm text-spruce">
              <label className="inline-flex items-center gap-2">
                <input
                  type="radio"
                  name="image_mode"
                  checked={imageMode === 'upload'}
                  onChange={() => setImageMode('upload')}
                  disabled={isSubmitting}
                />
                Upload file
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="radio"
                  name="image_mode"
                  checked={imageMode === 'url'}
                  onChange={() => setImageMode('url')}
                  disabled={isSubmitting}
                />
                URL gambar
              </label>
            </div>

            {imageMode === 'upload' ? (
              <FormField
                id="image"
                label="Upload gambar"
                hint="Opsional. JPG, PNG, atau WEBP, maksimal 2 MB"
                error={fieldErrors.image}
              >
                {(props) => (
                  <input
                    {...props}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
                      setImageFile(file);
                      setImagePreviewUrl(file ? URL.createObjectURL(file) : null);
                      if (file) setImageUrl('');
                    }}
                    disabled={isSubmitting}
                    className={`h-11 py-2 ${inputBaseClass(Boolean(fieldErrors.image))}`}
                  />
                )}
              </FormField>
            ) : (
              <FormField
                id="image_url"
                label="URL gambar"
                hint="Harus diawali http:// atau https://"
                error={fieldErrors.image_url}
              >
                {(props) => (
                  <input
                    {...props}
                    type="url"
                    value={imageUrl}
                    onChange={(e) => {
                      const value = e.target.value;
                      setImageUrl(value);
                      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
                      setImageFile(null);
                      setImagePreviewUrl(null);
                    }}
                    disabled={isSubmitting}
                    placeholder="https://example.com/produk.jpg"
                    className={`h-11 ${inputBaseClass(Boolean(fieldErrors.image_url))}`}
                  />
                )}
              </FormField>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
            <button
              type="submit"
              disabled={isSubmitting || (isEdit && !isDirty)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[6px] bg-spruce px-5 text-sm font-semibold text-snow transition-colors hover:bg-spruce-hover disabled:cursor-not-allowed disabled:bg-mist disabled:text-slate"
            >
              {isSubmitting ? <Spinner className="h-4 w-4" /> : null}
              <span>{isSubmitting ? 'Menyimpan...' : 'Simpan'}</span>
            </button>

            <button
              type="button"
              onClick={handleCancel}
              disabled={isSubmitting}
              className="inline-flex h-11 items-center justify-center rounded-[6px] border border-stone bg-snow px-5 text-sm font-semibold text-spruce transition-colors hover:bg-mist/50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Batal
            </button>
          </div>
        </form>

        {/* Pratinjau gambar */}
        <aside className="rounded-[6px] border border-line bg-snow p-4">
          <h2 className="text-sm font-semibold text-spruce">Pratinjau gambar</h2>
          <div className="mt-3 aspect-[4/3] w-full overflow-hidden rounded-[6px] border border-line bg-mist">
            {isValidPreviewUrl && !previewFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewSource}
                alt={name.trim() || 'Pratinjau produk'}
                onError={() => setFailedPreviewUrl(previewSource)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-4 text-center text-xs text-slate">
                <svg className="mb-2 h-8 w-8 text-slate/70" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 17l5.5-7 4 5 3-3.5L21 17H3z" />
                  <circle cx="8.5" cy="7.5" r="1.5" />
                </svg>
                <span>
                  {previewFailed
                    ? 'Gambar tidak dapat dimuat'
                    : 'Belum ada gambar'}
                </span>
              </div>
            )}
          </div>
          {previewFailed ? (
            <p className="mt-2 text-xs text-danger" role="status">
              URL gambar tidak dapat dimuat
            </p>
          ) : null}
        </aside>
      </div>

      <ConfirmDialog
        open={leaveDialogOpen}
        title="Perubahan belum disimpan"
        description="Ada perubahan pada form yang belum disimpan. Yakin ingin keluar?"
        confirmLabel="Tinggalkan"
        cancelLabel="Tetap di halaman"
        confirmVariant="primary"
        onConfirm={() => {
          setLeaveDialogOpen(false);
          router.push(getProductsReturnUrl());
        }}
        onCancel={() => setLeaveDialogOpen(false)}
      />
    </>
  );
}
