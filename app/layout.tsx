import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Barlow_Condensed, Public_Sans } from 'next/font/google';
import { ToastProvider } from '@/context/ToastContext';
import { CartProvider } from '@/context/CartContext';
import './globals.css';

const display = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const sans = Public_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'MiniShop',
  description: 'Toko perlengkapan outdoor MiniShop',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${display.variable} ${sans.variable} h-full antialiased`}>
      <body className="min-h-full bg-fog text-spruce font-sans">
        <ToastProvider><CartProvider>{children}</CartProvider></ToastProvider>
      </body>
    </html>
  );
}
