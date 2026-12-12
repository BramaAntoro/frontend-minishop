import { Suspense } from 'react';
import { LoginForm } from '@/components/admin/LoginForm';
import { Spinner } from '@/components/ui/Spinner';

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-fog px-4 py-12">
      <div className="w-full max-w-[420px]">
        <div className="mb-6">
          <span className="font-display text-[22px] leading-[26px] font-bold text-spruce">
            MiniShop
          </span>
        </div>
        <Suspense
          fallback={
            <div className="flex min-h-[280px] items-center justify-center rounded-[6px] border border-line bg-snow p-6">
              <Spinner className="h-5 w-5 text-spruce" label="Memuat halaman login..." />
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
