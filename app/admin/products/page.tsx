'use client';

import { useAuth } from '@/context/AuthContext';

export default function AdminProductsPage() {
  const { user } = useAuth();

  return (
    <section className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="h-7 w-1 rounded-[2px] bg-blaze" aria-hidden="true" />
        <h1 className="font-display text-[36px] leading-[40px] font-bold text-spruce">
          Produk
        </h1>
      </div>

      <div className="rounded-[6px] border border-line bg-snow p-6">
        <p className="text-sm text-slate">
          Selamat datang, <span className="font-semibold text-spruce">{user?.name ?? 'Admin'}</span>{' '}
          ({user?.email}). Daftar dan pengelolaan produk akan ditampilkan di sini.
        </p>
      </div>
    </section>
  );
}
