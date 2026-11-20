import * as React from 'react';
import { cn } from '@/lib/utils';

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'min-h-20 w-full rounded-md border border-input bg-surface px-3 py-2 text-base transition-colors duration-[var(--duration-fast)] placeholder:text-subtle-foreground disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 md:text-sm',
        'aria-invalid:border-danger',
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
