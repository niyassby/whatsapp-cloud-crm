'use client';

import { CalendarDays, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

/*
 * Dates travel as plain "YYYY-MM-DD" strings (and "YYYY-MM-DDTHH:mm" for date and time), exactly
 * what the native inputs these replace produced, so the API calls and the organization's time
 * zone handling are unchanged. The calendar works on local midnight of that day, only for display.
 */

function toDate(value: string | undefined | null): Date | undefined {
  const m = value ? /^(\d{4})-(\d{2})-(\d{2})/.exec(value) : null;
  if (!m) return undefined;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function toValue(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

const LABEL = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "12 Nov 2026" for "2026-11-12", the same on every browser (fixed locale, no zone shift). */
export function formatDateValue(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!m) return value;
  return LABEL.format(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
}

function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const q = window.matchMedia('(max-width: 639px)');
    const update = () => setNarrow(q.matches);
    update();
    q.addEventListener('change', update);
    return () => q.removeEventListener('change', update);
  }, []);
  return narrow;
}

function disabledFor(min?: string, max?: string) {
  const before = toDate(min);
  const after = toDate(max);
  const rules = [];
  if (before) rules.push({ before });
  if (after) rules.push({ after });
  return rules;
}

const triggerClass =
  'h-9 justify-start gap-2 border-border-strong bg-surface px-3 font-normal text-foreground hover:bg-hover';

/** One day. Replaces `<input type="date">`. */
export function DatePicker({
  id,
  value,
  onChange,
  min,
  max,
  placeholder = 'Pick a date',
  clearable,
  disabled,
  className,
  'aria-label': ariaLabel,
}: {
  id?: string;
  /** "YYYY-MM-DD", or "" for none. */
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  /** Shows an × that empties the value. */
  clearable?: boolean;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = toDate(value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className={cn('relative inline-flex w-44', className)}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-label={ariaLabel}
            className={cn(triggerClass, 'w-full', clearable && value && 'pr-8')}
          >
            <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
            <span className={cn('truncate', !value && 'text-subtle-foreground')}>
              {value ? formatDateValue(value) : placeholder}
            </span>
          </Button>
        </PopoverTrigger>
        {clearable && value && !disabled && (
          <button
            type="button"
            aria-label="Clear date"
            onClick={() => onChange('')}
            className="absolute top-1/2 right-2 inline-flex size-5 -translate-y-1/2 items-center justify-center rounded-xs text-muted-foreground hover:bg-hover hover:text-foreground"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        )}
      </div>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected ?? toDate(max)}
          captionLayout="dropdown"
          disabled={disabledFor(min, max)}
          onSelect={(d) => {
            if (d) onChange(toValue(d));
            setOpen(false);
          }}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}

/**
 * A from and to day in one control, two months side by side (one on phones). Replaces a pair of
 * date inputs. Either end may be empty when `clearable`.
 */
export function DateRangePicker({
  id,
  from,
  to,
  onChange,
  min,
  max,
  placeholder = 'Pick dates',
  clearable,
  className,
  'aria-label': ariaLabel = 'Date range',
}: {
  id?: string;
  from: string;
  to: string;
  onChange: (range: { from: string; to: string }) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  clearable?: boolean;
  className?: string;
  'aria-label'?: string;
}) {
  const [open, setOpen] = useState(false);
  const narrow = useNarrow();
  // Kept while choosing, so the first click does not apply a one-day range straight away.
  const [draft, setDraft] = useState<DateRange | undefined>();
  const range: DateRange | undefined = draft ?? { from: toDate(from), to: toDate(to) };
  const text =
    from && to
      ? `${formatDateValue(from)} – ${formatDateValue(to)}`
      : from
        ? `From ${formatDateValue(from)}`
        : to
          ? `Until ${formatDateValue(to)}`
          : placeholder;
  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        setDraft(undefined);
      }}
    >
      <div className={cn('relative inline-flex w-64 max-w-full', className)}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            aria-label={`${ariaLabel}: ${text}`}
            className={cn(triggerClass, 'w-full', clearable && (from || to) && 'pr-8')}
          >
            <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
            <span className={cn('tnum truncate', !from && !to && 'text-subtle-foreground')}>
              {text}
            </span>
          </Button>
        </PopoverTrigger>
        {clearable && (from || to) && (
          <button
            type="button"
            aria-label="Clear dates"
            onClick={() => onChange({ from: '', to: '' })}
            className="absolute top-1/2 right-2 inline-flex size-5 -translate-y-1/2 items-center justify-center rounded-xs text-muted-foreground hover:bg-hover hover:text-foreground"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        )}
      </div>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="range"
          numberOfMonths={narrow ? 1 : 2}
          selected={range}
          defaultMonth={toDate(from) ?? toDate(to) ?? toDate(max)}
          disabled={disabledFor(min, max)}
          onSelect={(_range, day) => {
            // First click starts a new range at that day; the second click finishes it.
            if (!draft?.from || draft.to) {
              setDraft({ from: day, to: undefined });
              return;
            }
            const [a, b] = day < draft.from ? [day, draft.from] : [draft.from, day];
            onChange({ from: toValue(a), to: toValue(b) });
            setOpen(false);
            setDraft(undefined);
          }}
          autoFocus
        />
        <div className="flex items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
          <span>
            {draft?.from && !draft.to ? 'Now pick the last day' : 'Pick the first and last day'}
          </span>
          {draft?.from && (
            <Button
              size="xs"
              variant="secondary"
              onClick={() => {
                onChange({ from: toValue(draft.from!), to: toValue(draft.to ?? draft.from!) });
                setOpen(false);
                setDraft(undefined);
              }}
            >
              Apply
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** A day and a time. Replaces `<input type="datetime-local">`; the value has the same shape. */
export function DateTimePicker({
  id,
  value,
  onChange,
  min,
  className,
  'aria-label': ariaLabel = 'Date and time',
}: {
  id?: string;
  /** "YYYY-MM-DDTHH:mm" */
  value: string;
  onChange: (value: string) => void;
  /** Same shape; days before its day are disabled. */
  min?: string;
  className?: string;
  'aria-label'?: string;
}) {
  const [day = '', time = '09:00'] = value.split('T');
  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      <DatePicker
        id={id}
        value={day}
        min={min?.slice(0, 10)}
        aria-label={`${ariaLabel}, day`}
        onChange={(d) => onChange(d ? `${d}T${time.slice(0, 5)}` : '')}
      />
      <Input
        type="time"
        aria-label={`${ariaLabel}, time`}
        className="h-9 w-28"
        value={time.slice(0, 5)}
        disabled={!day}
        onChange={(e) => onChange(`${day}T${e.target.value}`)}
      />
    </div>
  );
}
