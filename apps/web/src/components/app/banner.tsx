'use client';

import { X, type LucideIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Tone = 'info' | 'warning' | 'danger';

const TONE: Record<Tone, string> = {
  info: 'bg-info-subtle text-info',
  warning: 'bg-warning-subtle text-warning',
  danger: 'bg-danger-subtle text-danger',
};

/**
 * One notice strip for the whole shell. Dismissible banners remember the dismissal for the
 * browser session only (sessionStorage), so a real problem comes back next visit. Banners about
 * money, connections and impersonation are not dismissible: they stay until fixed.
 */
export function Banner({
  tone = 'warning',
  icon: Icon,
  children,
  action,
  dismissKey,
  testId,
}: {
  tone?: Tone;
  icon: LucideIcon;
  children: ReactNode;
  action?: ReactNode;
  /** Makes the banner dismissible. Unique per kind of banner (and per thing it is about). */
  dismissKey?: string;
  testId?: string;
}) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!dismissKey) return;
    try {
      if (sessionStorage.getItem(`wacrm.banner.${dismissKey}`)) setHidden(true);
    } catch {
      // Storage can be blocked; the banner then simply shows.
    }
  }, [dismissKey]);
  if (hidden) return null;

  return (
    <div
      role="status"
      data-testid={testId}
      className={cn(
        'flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-2 text-sm',
        TONE[tone],
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">{children}</span>
      {action}
      {dismissKey && (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Dismiss"
          className="text-current hover:bg-foreground/10"
          onClick={() => {
            setHidden(true);
            try {
              sessionStorage.setItem(`wacrm.banner.${dismissKey}`, '1');
            } catch {
              // ignore
            }
          }}
        >
          <X aria-hidden />
        </Button>
      )}
    </div>
  );
}
