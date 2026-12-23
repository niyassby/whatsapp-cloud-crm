'use client';

import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import type * as React from 'react';
import { DayPicker, getDefaultClassNames } from 'react-day-picker';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * shadcn's Calendar (react-day-picker 9), on our tokens. Use it through `DatePicker`,
 * `DateRangePicker` or `DateTimePicker` (components/patterns/date-picker.tsx), never a native
 * date input.
 */
function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = 'label',
  ...props
}: React.ComponentProps<typeof DayPicker>) {
  const d = getDefaultClassNames();
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      captionLayout={captionLayout}
      weekStartsOn={1}
      className={cn('p-3 [--cell-size:2.25rem]', className)}
      classNames={{
        root: cn('w-fit', d.root),
        months: cn('relative flex flex-col gap-4 sm:flex-row', d.months),
        month: cn('flex w-full flex-col gap-3', d.month),
        nav: cn('absolute inset-x-0 top-0 flex items-center justify-between gap-1', d.nav),
        button_previous: cn(
          buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
          'size-(--cell-size) aria-disabled:opacity-40',
          d.button_previous,
        ),
        button_next: cn(
          buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
          'size-(--cell-size) aria-disabled:opacity-40',
          d.button_next,
        ),
        month_caption: cn(
          'flex h-(--cell-size) items-center justify-center px-(--cell-size)',
          d.month_caption,
        ),
        dropdowns: cn('flex items-center justify-center gap-1.5 text-sm font-medium', d.dropdowns),
        dropdown_root: cn(
          'relative rounded-md border border-border-strong has-focus:ring-2 has-focus:ring-ring',
          d.dropdown_root,
        ),
        dropdown: cn('absolute inset-0 bg-surface opacity-0', d.dropdown),
        caption_label: cn(
          'text-sm font-medium select-none',
          captionLayout !== 'label' &&
            'flex h-8 items-center gap-1 rounded-md pr-1 pl-2 [&>svg]:size-3.5 [&>svg]:text-muted-foreground',
          d.caption_label,
        ),
        month_grid: 'w-full border-collapse',
        weekdays: cn('flex', d.weekdays),
        weekday: cn(
          'w-(--cell-size) text-[0.75rem] font-medium text-subtle-foreground select-none',
          d.weekday,
        ),
        week: cn('mt-1 flex w-full', d.week),
        day: cn(
          'relative size-(--cell-size) p-0 text-center text-sm select-none',
          '[&:first-child[data-selected=true]_button]:rounded-l-md [&:last-child[data-selected=true]_button]:rounded-r-md',
          d.day,
        ),
        day_button: cn(
          'tnum inline-flex size-(--cell-size) items-center justify-center rounded-md font-normal transition-colors duration-[var(--duration-fast)]',
          'hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
          'aria-selected:font-medium',
        ),
        range_start: cn(
          'rounded-l-md bg-accent-subtle [&>button]:bg-primary [&>button]:text-on-primary [&>button]:hover:bg-primary-hover',
          d.range_start,
        ),
        range_middle: cn(
          'rounded-none bg-accent-subtle [&>button]:rounded-none [&>button]:text-primary',
          d.range_middle,
        ),
        range_end: cn(
          'rounded-r-md bg-accent-subtle [&>button]:bg-primary [&>button]:text-on-primary [&>button]:hover:bg-primary-hover',
          d.range_end,
        ),
        selected: cn(
          '[&>button]:bg-primary [&>button]:text-on-primary [&>button]:hover:bg-primary-hover',
          d.selected,
        ),
        today: cn('[&>button]:ring-1 [&>button]:ring-border-strong [&>button]:ring-inset', d.today),
        outside: cn('text-subtle-foreground aria-selected:text-subtle-foreground', d.outside),
        disabled: cn('text-subtle-foreground opacity-50 [&>button]:cursor-not-allowed', d.disabled),
        hidden: cn('invisible', d.hidden),
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: c, ...rest }) => {
          const Icon =
            orientation === 'left'
              ? ChevronLeft
              : orientation === 'right'
                ? ChevronRight
                : ChevronDown;
          return <Icon className={cn('size-4', c)} aria-hidden {...rest} />;
        },
      }}
      {...props}
    />
  );
}

export { Calendar };
