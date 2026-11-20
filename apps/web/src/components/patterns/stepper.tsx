import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Progress through a real sequence (campaign and connect wizards). Numbers appear only here:
 * a feature list is not a sequence and must not be numbered.
 */
export function Stepper({
  steps,
  current,
  className,
}: {
  steps: string[];
  /** Zero-based index of the step being worked on. */
  current: number;
  className?: string;
}) {
  return (
    <ol className={cn('flex items-center gap-2 text-sm', className)} aria-label="Progress">
      {steps.map((label, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo';
        return (
          <li
            key={label}
            aria-current={state === 'current' ? 'step' : undefined}
            className="flex min-w-0 items-center gap-2"
          >
            <span
              className={cn(
                'tnum flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium',
                state === 'done' && 'border-primary bg-primary text-on-primary',
                state === 'current' && 'border-primary text-primary',
                state === 'todo' && 'border-border-strong text-muted-foreground',
              )}
            >
              {state === 'done' ? <Check className="size-3.5" aria-hidden /> : i + 1}
              {state === 'done' && <span className="sr-only">done</span>}
            </span>
            <span
              className={cn(
                'truncate',
                state === 'todo' ? 'text-muted-foreground' : 'font-medium',
                // On narrow screens only the current step keeps its label.
                state !== 'current' && 'max-sm:hidden',
              )}
            >
              {label}
            </span>
            {i < steps.length - 1 && (
              <span aria-hidden className="h-px w-6 shrink-0 bg-border-strong sm:w-10" />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Shows a shortcut next to an action: <KeyboardShortcutHint keys={['Ctrl', 'Enter']} /> */
export function KeyboardShortcutHint({ keys, className }: { keys: string[]; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} aria-hidden>
      {keys.map((k) => (
        <kbd
          key={k}
          className="rounded-xs border border-border-strong bg-muted px-1 font-sans text-[11px] leading-4 text-muted-foreground"
        >
          {k}
        </kbd>
      ))}
    </span>
  );
}
