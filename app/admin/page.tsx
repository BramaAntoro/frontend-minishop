'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Spinner } from '@/components/ui/Spinner';

export default function AdminIndexPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/admin/products');
  }, [router]);

  return (
    <div className="flex min-h-[200px] items-center justify-center">
      <Spinner className="h-5 w-5 text-spruce" label="Mengalihkan ke Produk..." />
    </div>
  );
}
