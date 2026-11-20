'use client';

import { formatMoney } from '@wacrm/shared';
import { formatDateTime, relativeTime } from '@/lib/format';
import { useTimezone } from '@/lib/use-timezone';
import { cn } from '@/lib/utils';

/** An amount in micro-units (1 unit = 1,000,000). Never pass a float: use the wallet's micros. */
export function Money({
  micros,
  currency,
  className,
  signed,
}: {
  micros: number;
  currency: string;
  className?: string;
  /** Show + for positive amounts (ledger credits). */
  signed?: boolean;
}) {
  const text = formatMoney(Math.abs(micros), currency);
  const sign = micros < 0 ? '-' : signed && micros > 0 ? '+' : '';
  return <span className={cn('tnum whitespace-nowrap', className)}>{`${sign}${text}`}</span>;
}

/**
 * "5 min ago", "Yesterday", "12 Nov", in the organization's time zone. The full date and
 * time are in the title and the <time> element, for hovering and for screen readers.
 */
export function RelativeTime({
  value,
  className,
}: {
  value: string | number | Date | null | undefined;
  className?: string;
}) {
  const tz = useTimezone();
  if (value == null) return <span className={className}>-</span>;
  const iso = new Date(value).toISOString();
  return (
    <time dateTime={iso} title={formatDateTime(value, tz)} className={cn('tnum', className)}>
      {relativeTime(value, tz)}
    </time>
  );
}
