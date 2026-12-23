'use client';

import { ChevronLeft, ChevronRight, ChevronsLeft, ListFilter } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { FilterBar, type FilterChip } from './filter-bar';

/** A select filter over one value of each row. Options come from the rows unless given. */
export interface TableFilter<T> {
  id: string;
  /** "Status" */
  label: string;
  value: (row: T) => string | null | undefined;
  options?: { value: string; label: string }[];
  /** Turns a raw value into words when the options are worked out from the rows. */
  optionLabel?: (value: string) => string;
}

export const PAGE_SIZES = [10, 25, 50, 100] as const;
const ALL = '__all';

export interface TableView<T> {
  /** The rows of the current page. */
  rows: T[];
  /** Every row that passes the search and filters (all pages). */
  matched: T[];
  /** Rows loaded, before searching or filtering. */
  total: number;
  query: string;
  setQuery: (q: string) => void;
  values: Record<string, string>;
  setValue: (id: string, value: string | null) => void;
  /** Search or a filter is set. */
  active: boolean;
  clear: () => void;
  chips: FilterChip[];
  filters: TableFilter<T>[];
  searchable: boolean;
  page: number;
  setPage: (p: number) => void;
  pageCount: number;
  pageSize: number;
  setPageSize: (n: number) => void;
  /** 1-based index of the first and last row shown. */
  from: number;
  to: number;
}

/**
 * Search, select filters and pages over rows already on the client. Every table uses it, either
 * through `DataTable` or directly beside a plain `Table`. Lists that are cursor-paged by the API
 * keep their cursor: the pager's Next asks for more when it reaches the last loaded page.
 */
export function useTableView<T>(
  rows: T[],
  {
    searchText,
    filters = [],
    pageSize: initialPageSize = 25,
    paginate = true,
  }: {
    /** Text the search box matches, case-insensitively. Leave out to hide the search box. */
    searchText?: (row: T) => string;
    filters?: TableFilter<T>[];
    pageSize?: number;
    /** False for virtualized tables, which scroll instead. */
    paginate?: boolean;
  } = {},
): TableView<T> {
  const [query, setQueryState] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [page, setPage] = useState(0);
  const [pageSize, setPageSizeState] = useState(initialPageSize);

  const matched = useMemo(() => {
    const q = query.trim().toLowerCase();
    const set = filters.filter((f) => values[f.id] !== undefined);
    if (!q && set.length === 0) return rows;
    return rows.filter((r) => {
      if (q && searchText && !searchText(r).toLowerCase().includes(q)) return false;
      return set.every((f) => (f.value(r) ?? '') === values[f.id]);
    });
    // `filters` and `searchText` are usually inline; their behaviour follows the values.
  }, [rows, query, values]);

  const size = paginate ? pageSize : Math.max(matched.length, 1);
  const pageCount = Math.max(1, Math.ceil(matched.length / size));
  const current = Math.min(page, pageCount - 1);
  const start = current * size;
  const pageRows = useMemo(
    () => (paginate ? matched.slice(start, start + size) : matched),
    [matched, start, size, paginate],
  );

  const setQuery = (q: string) => {
    setQueryState(q);
    setPage(0);
  };
  const setValue = (id: string, value: string | null) => {
    setValues((v) => {
      const next = { ...v };
      if (value === null) delete next[id];
      else next[id] = value;
      return next;
    });
    setPage(0);
  };
  const clear = () => {
    setQueryState('');
    setValues({});
    setPage(0);
  };

  const labelFor = (f: TableFilter<T>, v: string) =>
    f.options?.find((o) => o.value === v)?.label ?? f.optionLabel?.(v) ?? (v || '(none)');
  const chips: FilterChip[] = [
    ...(query.trim()
      ? [{ id: 'search', label: `Search: ${query.trim()}`, onRemove: () => setQuery('') }]
      : []),
    ...filters
      .filter((f) => values[f.id] !== undefined)
      .map((f) => ({
        id: f.id,
        label: `${f.label}: ${labelFor(f, values[f.id]!)}`,
        onRemove: () => setValue(f.id, null),
      })),
  ];

  return {
    rows: pageRows,
    matched,
    total: rows.length,
    query,
    setQuery,
    values,
    setValue,
    active: chips.length > 0,
    clear,
    chips,
    filters,
    searchable: Boolean(searchText),
    page: current,
    setPage,
    pageCount,
    pageSize,
    setPageSize: (n) => {
      setPageSizeState(n);
      setPage(0);
    },
    from: matched.length === 0 ? 0 : start + 1,
    to: Math.min(start + size, matched.length),
  };
}

/** The options of a filter: given ones, else the distinct values in the rows. */
function optionsOf<T>(f: TableFilter<T>, rows: T[]) {
  if (f.options) return f.options;
  const seen = new Set<string>();
  for (const r of rows) seen.add(f.value(r) ?? '');
  return [...seen]
    .sort((a, b) => a.localeCompare(b))
    .map((v) => ({ value: v, label: f.optionLabel?.(v) ?? (v || '(none)') }));
}

/**
 * Search box and one select per filter, with the active filters as removable chips. Renders
 * nothing when the table has neither search nor filters.
 */
export function TableToolbar<T>({
  view,
  rows,
  searchPlaceholder = 'Search',
  searchLabel,
  children,
  trailing,
  className,
}: {
  view: TableView<T>;
  /** All loaded rows, for working out filter options. */
  rows: T[];
  searchPlaceholder?: string;
  /** Accessible name of the search box; defaults to the placeholder. */
  searchLabel?: string;
  /** Extra controls after the filters. */
  children?: ReactNode;
  trailing?: ReactNode;
  className?: string;
}) {
  if (!view.searchable && view.filters.length === 0 && !children && !trailing) return null;
  return (
    <FilterBar
      className={className}
      search={view.searchable ? view.query : undefined}
      onSearchChange={view.searchable ? view.setQuery : undefined}
      searchPlaceholder={searchPlaceholder}
      searchLabel={searchLabel ?? searchPlaceholder}
      chips={view.chips}
      onClear={view.clear}
      trailing={trailing}
    >
      {view.filters.map((f) => (
        <Select
          key={f.id}
          value={view.values[f.id] === undefined ? ALL : encode(view.values[f.id]!)}
          onValueChange={(v) => view.setValue(f.id, v === ALL ? null : decode(v))}
        >
          <SelectTrigger size="sm" className="w-auto min-w-36" aria-label={`Filter by ${f.label}`}>
            <ListFilter className="size-3.5 text-subtle-foreground" aria-hidden />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All {f.label.toLowerCase()}</SelectItem>
            {optionsOf(f, rows).map((o) => (
              <SelectItem key={o.value} value={encode(o.value)}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
      {children}
    </FilterBar>
  );
}

// Radix Select refuses an empty value, so the empty string travels under a placeholder.
const EMPTY = '__empty';
const encode = (v: string) => (v === '' ? EMPTY : v);
const decode = (v: string) => (v === EMPTY ? '' : v);

/**
 * "1–25 of 80", rows per page, and page buttons. With a cursor-paged list (`hasMore`), Next on the
 * last loaded page loads the next batch and moves to it.
 */
export function TablePagination<T>({
  view,
  hasMore,
  onLoadMore,
  loadingMore,
  noun = 'rows',
  className,
}: {
  view: TableView<T>;
  hasMore?: boolean;
  onLoadMore?: () => void;
  loadingMore?: boolean;
  /** "invoices" */
  noun?: string;
  className?: string;
}) {
  const advance = useRef(false);
  const { total, page, pageCount, setPage } = view;
  // After a load triggered by Next, move to the page that just arrived.
  useEffect(() => {
    if (advance.current && !loadingMore) {
      advance.current = false;
      if (page < pageCount - 1) setPage(page + 1);
    }
  }, [total, loadingMore, page, pageCount, setPage]);

  const last = view.page >= view.pageCount - 1;
  const canLoad = Boolean(hasMore && onLoadMore);
  const next = () => {
    if (!last) view.setPage(view.page + 1);
    else if (canLoad) {
      advance.current = true;
      onLoadMore?.();
    }
  };
  const count = view.matched.length;

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground',
        className,
      )}
    >
      <span className="tnum" role="status">
        {count === 0
          ? view.active
            ? `No ${noun} match`
            : `No ${noun}`
          : `${view.from}–${view.to} of ${count}${hasMore ? '+' : ''}${
              view.active && count !== total ? ` (filtered from ${total})` : ''
            }`}
      </span>
      <div className="flex items-center gap-1.5">
        <span className="max-sm:hidden">Rows per page</span>
        <Select value={String(view.pageSize)} onValueChange={(v) => view.setPageSize(Number(v))}>
          <SelectTrigger size="sm" className="h-7 w-auto" aria-label="Rows per page">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {PAGE_SIZES.map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="tnum px-1.5 max-sm:hidden">
          Page {view.page + 1} of {view.pageCount}
          {hasMore ? '+' : ''}
        </span>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="First page"
          disabled={view.page === 0}
          onClick={() => view.setPage(0)}
        >
          <ChevronsLeft aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Previous page"
          disabled={view.page === 0}
          onClick={() => view.setPage(view.page - 1)}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={last && canLoad ? 'Load more and go to the next page' : 'Next page'}
          disabled={last && !canLoad}
          loading={loadingMore}
          onClick={next}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>
    </div>
  );
}

/**
 * A plain `Table` with the shared search, filters and pager around it, in the panel style of
 * `DataTable`. Render `view.rows` inside, not the full list.
 */
export function TableCard<T>({
  view,
  rows,
  children,
  searchPlaceholder,
  toolbar,
  hasMore,
  onLoadMore,
  loadingMore,
  noun,
  footer = true,
  className,
}: {
  view: TableView<T>;
  /** All loaded rows (for filter options). */
  rows: T[];
  children: ReactNode;
  searchPlaceholder?: string;
  /** Extra controls in the toolbar. */
  toolbar?: ReactNode;
  hasMore?: boolean;
  onLoadMore?: () => void;
  loadingMore?: boolean;
  noun?: string;
  /** False hides the pager (a list that cannot grow past a page). */
  footer?: boolean;
  className?: string;
}) {
  const bar = view.searchable || view.filters.length > 0 || toolbar;
  return (
    <div className={cn('min-w-0 max-w-full rounded-lg border bg-surface', className)}>
      {bar && (
        <div className="border-b px-3 py-2">
          <TableToolbar view={view} rows={rows} searchPlaceholder={searchPlaceholder}>
            {toolbar}
          </TableToolbar>
        </div>
      )}
      {children}
      {view.active && view.matched.length === 0 && (
        <p className="px-3 py-6 text-center text-sm text-muted-foreground">
          Nothing matches these filters.{' '}
          <button type="button" className="text-primary underline" onClick={view.clear}>
            Clear filters
          </button>
        </p>
      )}
      {footer && (
        <TablePagination
          view={view}
          hasMore={hasMore}
          onLoadMore={onLoadMore}
          loadingMore={loadingMore}
          noun={noun}
        />
      )}
    </div>
  );
}
