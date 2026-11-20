import { AlertCircle, Inbox, Lock, SearchX, Sparkles, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { describeError } from '@/lib/errors';
import { cn } from '@/lib/utils';

function Shell({
  icon: Icon,
  tone = 'muted',
  title,
  children,
  actions,
  compact,
  role,
}: {
  icon: LucideIcon;
  tone?: 'muted' | 'danger' | 'brand';
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  compact?: boolean;
  role?: 'alert' | 'status';
}) {
  return (
    <div
      role={role}
      className={cn(
        'mx-auto flex max-w-md flex-col items-center text-center',
        compact ? 'py-8' : 'py-16',
      )}
    >
      <span
        className={cn(
          'flex size-10 items-center justify-center rounded-lg',
          tone === 'danger' && 'bg-danger-subtle text-danger',
          tone === 'brand' && 'bg-accent-subtle text-primary',
          tone === 'muted' && 'bg-muted text-muted-foreground',
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <h2 className="mt-3 text-base font-semibold">{title}</h2>
      {children && <div className="mt-1 text-sm text-muted-foreground">{children}</div>}
      {actions && <div className="mt-4 flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  );
}

/**
 * Nothing here yet (first use), nothing matched (filtered), or not allowed (no-permission).
 * Say what the area is for and offer the one next action.
 */
export function EmptyState({
  variant = 'first-use',
  title,
  description,
  action,
  onClearFilters,
  icon,
  compact,
}: {
  variant?: 'first-use' | 'filtered' | 'no-permission';
  title?: string;
  description?: ReactNode;
  /** The one next step, usually a primary Button. */
  action?: ReactNode;
  /** For the filtered variant: shows a "Clear filters" button. */
  onClearFilters?: () => void;
  icon?: LucideIcon;
  compact?: boolean;
}) {
  if (variant === 'filtered') {
    return (
      <Shell
        icon={icon ?? SearchX}
        title={title ?? 'Nothing matches these filters'}
        compact={compact}
        actions={
          onClearFilters ? (
            <Button variant="secondary" size="sm" onClick={onClearFilters}>
              Clear filters
            </Button>
          ) : (
            action
          )
        }
      >
        {description ?? 'Try a different search or remove a filter.'}
      </Shell>
    );
  }
  if (variant === 'no-permission') {
    return (
      <Shell
        icon={icon ?? Lock}
        title={title ?? 'You do not have access to this'}
        compact={compact}
        actions={
          action ?? (
            <Button variant="secondary" size="sm" asChild>
              <Link href="/inbox">Go to inbox</Link>
            </Button>
          )
        }
      >
        {description ?? 'Ask an owner or admin of this workspace to give your role access.'}
      </Shell>
    );
  }
  return (
    <Shell
      icon={icon ?? Inbox}
      tone="brand"
      title={title ?? 'Nothing here yet'}
      compact={compact}
      actions={action}
    >
      {description}
    </Shell>
  );
}

/** What failed, how to fix it, and a retry. Pass the thrown error; wording comes from lib/errors. */
export function ErrorState({
  error,
  title,
  onRetry,
  compact,
}: {
  error?: unknown;
  title?: string;
  onRetry?: () => void;
  compact?: boolean;
}) {
  const d = describeError(error, 'Could not load this.');
  return (
    <Shell
      icon={AlertCircle}
      tone="danger"
      role="alert"
      title={title ?? d.title}
      compact={compact}
      actions={
        onRetry && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Try again
          </Button>
        )
      }
    >
      {title ? `${d.title} ` : ''}
      {d.fix}
      {d.code && (
        <span className="mt-2 block font-mono text-xs text-subtle-foreground">{d.code}</span>
      )}
    </Shell>
  );
}

/**
 * A feature the current plan does not include. Reading what already exists stays open
 * (CLAUDE.md, Phase 2.5); this replaces the action, not the data.
 */
export function PlanGate({
  feature,
  unlocks,
  plan,
  compact,
}: {
  feature: string;
  /** What the plan unlocks, in a sentence. */
  unlocks?: ReactNode;
  /** The plan that includes it, when known. */
  plan?: string;
  compact?: boolean;
}) {
  return (
    <Shell
      icon={Sparkles}
      tone="brand"
      title={`${feature} is not in your plan`}
      compact={compact}
      actions={
        <Button size="sm" asChild>
          <Link href="/settings/billing">{plan ? `See ${plan}` : 'See plans'}</Link>
        </Button>
      }
    >
      {unlocks}
      {plan ? ` Included from the ${plan} plan.` : ''}
    </Shell>
  );
}
