import type { ReactNode } from 'react';
import { Suspense } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-fog" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
