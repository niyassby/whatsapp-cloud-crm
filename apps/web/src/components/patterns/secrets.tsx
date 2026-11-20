'use client';

import { Check, Copy, Eye, EyeOff, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

async function copy(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
    return true;
  } catch {
    toast.error('Could not copy. Select the text and copy it by hand.');
    return false;
  }
}

/** A read-only value in mono with a copy button: IDs, webhook addresses, public keys. */
export function CopyField({
  value,
  label,
  className,
}: {
  value: string;
  /** Names what is copied, for the toast and screen readers ("Webhook address"). */
  label: string;
  className?: string;
}) {
  const [done, setDone] = useState(false);
  return (
    <div
      className={cn(
        'flex min-w-0 items-center gap-1 rounded-md border border-input bg-muted py-1 pr-1 pl-3',
        className,
      )}
    >
      <code
        className="min-w-0 flex-1 truncate font-mono text-xs"
        title={value}
        aria-label={label}
        data-testid="copy-field-value"
      >
        {value}
      </code>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`Copy ${label.toLowerCase()}`}
        onClick={async () => {
          if (await copy(value, label)) {
            setDone(true);
            setTimeout(() => setDone(false), 1500);
          }
        }}
      >
        {done ? <Check aria-hidden /> : <Copy aria-hidden />}
      </Button>
    </div>
  );
}

/**
 * A secret that is shown once (API key, webhook signing secret). Makes that obvious: a warning
 * that it will not be shown again, the value masked until revealed, copy, and a "I have saved
 * it" button that closes it.
 */
export function SecretReveal({
  value,
  label,
  onDone,
  doneLabel = 'I have saved it',
}: {
  value: string;
  label: string;
  onDone?: () => void;
  doneLabel?: string;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className="grid gap-3 rounded-lg border border-warning/40 bg-warning-subtle p-4">
      <p className="flex items-start gap-2 text-sm font-medium text-warning">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        Copy this {label.toLowerCase()} now. It is shown only once and cannot be recovered.
      </p>
      <div className="flex min-w-0 items-center gap-1 rounded-md border border-input bg-surface py-1 pr-1 pl-3">
        <code className="min-w-0 flex-1 truncate font-mono text-xs" data-testid="secret-value">
          {shown ? value : '•'.repeat(Math.min(value.length, 32))}
        </code>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={shown ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          onClick={() => setShown((s) => !s)}
        >
          {shown ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={() => void copy(value, label)}>
          <Copy aria-hidden /> Copy
        </Button>
      </div>
      {onDone && (
        <div>
          <Button type="button" size="sm" onClick={onDone}>
            {doneLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
