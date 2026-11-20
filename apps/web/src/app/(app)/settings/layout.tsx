'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { SETTINGS_GROUPS } from '@/lib/navigation';
import { useMe } from '@/lib/queries';
import { cn } from '@/lib/utils';

/**
 * Settings has its own layout: a grouped menu (Workspace, WhatsApp, Developers, Billing) beside the
 * page. Only entries the person's role can open are listed. On phones the menu becomes a row
 * that scrolls sideways above the page.
 */
export default function SettingsLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data: me } = useMe();
  const groups = SETTINGS_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((i) => !i.permission || me?.permissions.includes(i.permission)),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
      <div className="mt-5 flex flex-col gap-6 md:flex-row md:gap-8">
        <nav
          className="-mx-4 flex gap-1 overflow-x-auto px-4 md:mx-0 md:w-48 md:shrink-0 md:flex-col md:gap-5 md:overflow-visible md:px-0"
          aria-label="Settings"
        >
          {groups.map((g) => (
            <div key={g.title} className="flex gap-1 md:flex-col">
              <p className="hidden px-2.5 pb-1 text-xs font-medium text-subtle-foreground md:block">
                {g.title}
              </p>
              {g.items.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-hover hover:text-foreground pointer-coarse:py-2.5',
                      active &&
                        'bg-accent-subtle font-medium text-primary hover:bg-accent-subtle hover:text-primary',
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <section className="min-w-0 flex-1">{children}</section>
      </div>
    </div>
  );
}
