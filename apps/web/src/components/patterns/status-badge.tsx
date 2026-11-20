import { Loader2 } from 'lucide-react';
import { statusInfo, TONE_CLASSES, type StatusDomain } from '@/lib/status';
import { cn } from '@/lib/utils';

/**
 * The only way to show a status. Words, color and icon come from lib/status.ts, so
 * "paused" looks the same on a campaign list, a detail page and a report, and color is
 * never the only signal.
 */
export function StatusBadge({
  domain,
  status,
  label,
  className,
}: {
  domain: StatusDomain;
  status: string;
  /** Overrides the standard words (rarely needed). */
  label?: string;
  className?: string;
}) {
  const info = statusInfo(domain, status);
  const Icon = info.icon;
  return (
    <span
      data-status={status}
      className={cn(
        'inline-flex w-fit items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE_CLASSES[info.tone],
        className,
      )}
    >
      <Icon
        className={cn('size-3', info.icon === Loader2 && 'motion-safe:animate-spin')}
        aria-hidden
      />
      {label ?? info.label}
    </span>
  );
}
