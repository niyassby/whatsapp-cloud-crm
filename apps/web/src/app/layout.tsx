import type { Metadata } from 'next';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import { Providers } from '@/components/providers';
import { BRAND } from '@/lib/brand';
import { Toaster } from '@/components/ui/sonner';
import { fontVariables } from './fonts';
import './globals.css';

// TODO(branding): title/favicon per partner would plug in here.
export const metadata: Metadata = {
  title: { default: BRAND.name, template: `%s · ${BRAND.name}` },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // The per-request CSP nonce from proxy.ts. Reading it also renders every page per request,
  // which a nonce needs.
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body className="min-h-dvh antialiased">
        <Providers nonce={nonce}>{children}</Providers>
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
