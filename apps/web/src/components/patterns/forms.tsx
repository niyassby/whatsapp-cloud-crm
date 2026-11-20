'use client';

import { useEffect, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * A titled block of a page, separated from the next by a hairline: the replacement for
 * card-inside-page. Description sits on the left, fields on the right from md up.
 */
export function Section({
  title,
  description,
  actions,
  children,
  className,
  id,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
      className={cn('border-b py-6 first:pt-0 last:border-b-0', className)}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id ? `${id}-title` : undefined} className="text-base font-semibold">
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 max-w-[68ch] text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

/**
 * Warns before leaving a page with unsaved changes (closing the tab, reloading). Route changes
 * inside the app are the caller's job: this covers the browser-level exits.
 */
export function useUnsavedChangesGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);
}

/**
 * Wraps a settings form: its sections plus a sticky bar that appears once something changed.
 * The bar says what is going on ("Unsaved changes"), and offers Discard and Save changes.
 */
export function FormSection({
  dirty,
  saving,
  onSave,
  onDiscard,
  error,
  children,
  className,
}: {
  dirty: boolean;
  saving?: boolean;
  onSave: () => void;
  onDiscard: () => void;
  error?: string | null;
  children: ReactNode;
  className?: string;
}) {
  useUnsavedChangesGuard(dirty);
  return (
    <form
      className={cn('relative', className)}
      onSubmit={(e) => {
        e.preventDefault();
        if (dirty && !saving) onSave();
      }}
    >
      {children}
      {(dirty || error) && (
        <div
          role="region"
          aria-label="Save changes"
          className="sticky bottom-0 z-10 -mx-4 mt-6 flex flex-wrap items-center justify-between gap-3 border-t bg-surface-raised px-4 py-3 md:-mx-6 md:px-6"
        >
          <p
            role={error ? 'alert' : 'status'}
            className={cn('text-sm', error ? 'text-danger' : 'text-muted-foreground')}
          >
            {error ?? 'You have unsaved changes.'}
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={onDiscard} disabled={saving}>
              Discard
            </Button>
            <Button type="submit" loading={saving} disabled={!dirty}>
              Save changes
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}
