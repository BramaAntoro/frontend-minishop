'use client';

import { Suspense, useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { AdminShell } from '@/components/admin/AdminShell';
import { Spinner } from '@/components/ui/Spinner';
import { FormError } from '@/components/ui/FormError';

function AdminGuardSkeleton() {
  return (
    <div className="min-h-screen bg-fog lg:flex">
      <div className="hidden lg:block lg:w-60 lg:shrink-0 lg:bg-spruce" aria-hidden="true" />
      <div className="flex flex-1 flex-col p-4 md:p-6 lg:p-8">
        <div className="mx-auto w-full max-w-[1200px] space-y-4">
          <div className="flex items-center gap-3">
            <Spinner className="h-5 w-5 text-spruce" label="Memuat panel admin..." />
          </div>
          <div className="h-8 w-64 rounded-[6px] bg-mist" aria-hidden="true" />
          <div className="h-32 w-full rounded-[6px] bg-mist" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

function AdminLayoutInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, status, networkError, retryAuth } = useAuth();

  const isLoginPage = pathname === '/admin/login';

  useEffect(() => {
    if (isLoginPage) {
      return;
    }

    if (status === 'unauthenticated' && !networkError) {
      const nextPath = pathname || '/admin/products';
      router.replace(`/admin/login?next=${encodeURIComponent(nextPath)}`);
    }
  }, [isLoginPage, networkError, pathname, router, status]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (networkError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-fog p-4">
        <div className="w-full max-w-md rounded-[6px] border border-line bg-snow p-6">
          <h1 className="font-display text-[22px] leading-[26px] font-bold text-spruce">
            Gagal memverifikasi sesi
          </h1>
          <div className="mt-3">
            <FormError message={networkError} variant="banner" />
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void retryAuth()}
              className="inline-flex h-11 items-center justify-center rounded-[6px] bg-spruce px-5 text-sm font-semibold text-snow transition-colors hover:bg-spruce-hover"
            >
              Coba lagi
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'loading' || status === 'unauthenticated' || user?.role !== 'admin') {
    return <AdminGuardSkeleton />;
  }

  return <AdminShell>{children}</AdminShell>;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminGuardSkeleton />}>
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </Suspense>
  );
}
