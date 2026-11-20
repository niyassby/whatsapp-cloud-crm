'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { breadcrumbsFor, SECTION_TABS } from '@/lib/navigation';
import { cn } from '@/lib/utils';

/** Breadcrumbs for the current page (a quiet line, not a second title). */
export function Breadcrumbs() {
  const crumbs = breadcrumbsFor(usePathname());
  if (crumbs.length === 0) return null;
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1.5 text-sm text-muted-foreground">
        {crumbs.map((c, i) => (
          <li
            key={`${c.label}-${i}`}
            className={cn(
              'flex min-w-0 items-center gap-1.5',
              i < crumbs.length - 1 && 'max-sm:hidden',
            )}
          >
            {i > 0 && (
              <span aria-hidden className="max-sm:hidden">
                /
              </span>
            )}
            {c.href ? (
              <Link href={c.href} className="truncate hover:text-foreground hover:underline">
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className="truncate font-medium text-foreground">
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Tabs for pages that belong together (Dashboard, Contacts, Campaigns), under the top bar. */
export function SectionTabs() {
  const pathname = usePathname();
  const section = SECTION_TABS.find((s) => s.match(pathname));
  if (!section) return null;
  return (
    <nav
      aria-label="Section"
      className="flex gap-1 overflow-x-auto border-b bg-surface px-4 md:px-6"
    >
      {section.tabs.map((t) => {
        const active = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              '-mb-px whitespace-nowrap border-b-2 border-transparent px-3 py-2.5 text-sm text-muted-foreground hover:text-foreground',
              active && 'border-primary font-medium text-foreground',
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
