'use client';

import type { MeResponse } from '@wacrm/shared';
import { Menu } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isActivePath, MAIN_NAV, MOBILE_NAV } from '@/lib/navigation';
import { cn } from '@/lib/utils';

/** Bottom bar on phones: the sections used most, then "More" for the full menu. */
export function MobileBottomBar({
  me,
  onMore,
}: {
  me: MeResponse | undefined;
  onMore: () => void;
}) {
  const pathname = usePathname();
  const items = MOBILE_NAV.map((href) => MAIN_NAV.find((n) => n.href === href)).filter(
    (n): n is (typeof MAIN_NAV)[number] =>
      Boolean(n) && (!n?.permission || Boolean(me?.permissions.includes(n.permission))),
  );

  const cls =
    'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] text-muted-foreground';
  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {items.map((n) => {
        const active = isActivePath(pathname, n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? 'page' : undefined}
            className={cn(cls, active && 'font-medium text-primary')}
          >
            <n.icon className="size-5" aria-hidden />
            {n.label}
          </Link>
        );
      })}
      <button type="button" onClick={onMore} className={cls}>
        <Menu className="size-5" aria-hidden />
        More
      </button>
    </nav>
  );
}
