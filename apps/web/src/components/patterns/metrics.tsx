import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * One metric: a small label, the value, and a line of context. Cells sit in a MetricRow,
 * which draws one container with dividers instead of a card per number.
 */
export function StatCard({
  label,
  value,
  hint,
  className,
  testId,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
  /** For tests: placed on the value. */
  testId?: string;
}) {
  return (
    <div className={cn('min-w-0 px-4 py-3', className)}>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd data-testid={testId} className="tnum mt-1 truncate text-xl font-semibold">
        {value}
      </dd>
      {hint && <dd className="mt-0.5 text-xs text-subtle-foreground">{hint}</dd>}
    </div>
  );
}

export function MetricRow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <dl
      className={cn(
        'grid grid-cols-2 divide-x divide-y rounded-lg border bg-surface sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] sm:divide-y-0 [&>*:nth-child(2n+1)]:border-l-0',
        className,
      )}
    >
      {children}
    </dl>
  );
}

/**
 * Usage against a plan limit. Turns warning at 80% and danger at 100%, and says so in words
 * (not only color): "Almost full", "Limit reached".
 */
export function UsageMeter({
  label,
  used,
  limit,
  format = (n) => n.toLocaleString('en-GB'),
  testId,
}: {
  label: string;
  used: number;
  /** null means the plan has no limit. */
  limit: number | null;
  format?: (n: number) => string;
  /** For tests: placed on the "2 of 10" text. */
  testId?: string;
}) {
  const ratio = limit ? Math.min(used / limit, 1) : 0;
  const state = !limit ? 'ok' : used >= limit ? 'full' : ratio >= 0.8 ? 'near' : 'ok';
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className="tnum text-muted-foreground">
          <span data-testid={testId}>
            {format(used)}
            {limit ? ` of ${format(limit)}` : ''}
          </span>
          {!limit && ' (no limit)'}
        </span>
      </div>
      {limit ? (
        <div
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-valuenow={Math.min(used, limit)}
          className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className={cn(
              'h-full rounded-full',
              state === 'full' && 'bg-danger',
              state === 'near' && 'bg-warning',
              state === 'ok' && 'bg-primary',
            )}
            style={{ width: `${ratio * 100}%` }}
          />
        </div>
      ) : null}
      {state !== 'ok' && (
        <p className={cn('mt-1 text-xs', state === 'full' ? 'text-danger' : 'text-warning')}>
          {state === 'full' ? 'Limit reached' : 'Almost full'}
        </p>
      )}
    </div>
  );
}
