'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Spinner } from '@/components/ui/Spinner';

interface NavItem {
  label: string;
  href?: string;
  disabled?: boolean;
}

const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: 'Produk', href: '/admin/products' },
  { label: 'Kategori', href: '/admin/categories' },
  { label: 'Order', href: '/admin/orders' },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!drawerOpen) {
      return;
    }

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [drawerOpen]);

  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }
    setIsLoggingOut(true);
    await logout();
  };

  const renderNavLinks = () => (
    <nav aria-label="Navigasi admin" className="flex-1 space-y-1 px-3 py-4">
      {ADMIN_NAV_ITEMS.map((item) => {
        const isActive = item.href
          ? pathname === item.href || pathname.startsWith(`${item.href}/`)
          : false;

        if (item.disabled || !item.href) {
          return (
            <span
              key={item.label}
              aria-disabled="true"
              className="flex min-h-[40px] cursor-not-allowed items-center justify-between rounded-[6px] px-3 text-sm text-snow/55 select-none"
            >
              <span className="flex items-center gap-2.5">
                <span className="h-4 w-1 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </span>
              <span className="rounded-[2px] bg-snow/10 px-1.5 py-0.5 text-[11px] text-snow/65">
                Segera
              </span>
            </span>
          );
        }

        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={() => setDrawerOpen(false)}
            className={`flex min-h-[40px] items-center gap-2.5 rounded-[6px] px-3 text-sm transition-colors ${
              isActive
                ? 'bg-snow/10 font-semibold text-snow'
                : 'text-snow/85 hover:bg-snow/5 hover:text-snow'
            }`}
          >
            <span
              className={`h-4 w-1 shrink-0 rounded-[2px] ${
                isActive ? 'bg-blaze' : 'bg-transparent'
              }`}
              aria-hidden="true"
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const renderUserFooter = () => (
    <div className="border-t border-snow/15 p-4">
      {user ? (
        <div className="mb-3">
          <p className="truncate text-sm font-semibold text-snow">{user.name}</p>
          <p className="truncate text-xs text-snow/75">{user.email}</p>
        </div>
      ) : null}
      <button
        type="button"
        onClick={handleLogout}
        disabled={isLoggingOut}
        className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-[6px] border border-snow/25 bg-transparent px-4 text-sm font-semibold text-snow transition-colors hover:bg-snow/10 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoggingOut ? (
          <>
            <Spinner className="h-4 w-4" />
            <span>Keluar...</span>
          </>
        ) : (
          <span>Keluar</span>
        )}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-fog text-spruce lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:shrink-0 lg:flex-col lg:bg-spruce lg:text-snow">
        <div className="border-b border-snow/15 px-5 py-5">
          <div className="font-display text-[22px] leading-[26px] font-bold text-snow">
            MiniShop
          </div>
          <div className="text-xs font-medium text-snow/75">Panel Admin</div>
        </div>
        {renderNavLinks()}
        {renderUserFooter()}
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-snow/15 bg-spruce px-4 text-snow lg:hidden">
        <div className="flex items-center gap-3">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Buka menu navigasi"
            aria-expanded={drawerOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] text-snow hover:bg-snow/10"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div>
            <span className="font-display text-lg font-bold text-snow">MiniShop</span>
            <span className="ml-2 text-xs text-snow/75">Admin</span>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      {drawerOpen ? (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi admin"
        >
          <div
            className="fixed inset-0 bg-spruce/50"
            aria-hidden="true"
            onClick={() => {
              setDrawerOpen(false);
              menuButtonRef.current?.focus();
            }}
          />
          <aside className="relative z-10 flex w-64 max-w-[80vw] flex-col bg-spruce text-snow shadow-[0_8px_24px_rgba(23,53,45,0.16)]">
            <div className="flex items-center justify-between border-b border-snow/15 px-4 py-4">
              <div>
                <div className="font-display text-xl font-bold text-snow">MiniShop</div>
                <div className="text-xs text-snow/75">Panel Admin</div>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  menuButtonRef.current?.focus();
                }}
                aria-label="Tutup menu navigasi"
                className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] text-snow hover:bg-snow/10"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            {renderNavLinks()}
            {renderUserFooter()}
          </aside>
        </div>
      ) : null}

      {/* Main content */}
      <main className="min-w-0 flex-1 p-4 md:p-6 lg:p-8">
        <div className="mx-auto max-w-[1200px]">{children}</div>
      </main>
    </div>
  );
}
