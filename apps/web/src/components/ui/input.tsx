import * as React from 'react';
import { cn } from '@/lib/utils';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        // 16px on small screens stops iOS zooming into the field; 14px from md up.
        'h-9 w-full min-w-0 rounded-md border border-input bg-surface px-3 py-1 text-base transition-colors duration-[var(--duration-fast)] file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-subtle-foreground disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 md:text-sm pointer-coarse:min-h-10',
        'aria-invalid:border-danger',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
