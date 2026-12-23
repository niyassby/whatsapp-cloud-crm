'use client';

import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowDown, ArrowUp, ChevronsUpDown, Columns3, Rows3, X } from 'lucide-react';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { EmptyState, ErrorState } from './states';
import { type TableFilter, TablePagination, TableToolbar, useTableView } from './table-view';

export interface Column<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Makes the column sortable. Sorting applies to the rows loaded so far (lists are cursor-paged). */
  sortValue?: (row: T) => string | number | null | undefined;
  align?: 'left' | 'right';
  /** Tailwind width/visibility classes for the header and cells (for example "w-40 max-md:hidden"). */
  className?: string;
  /** Cannot be hidden from the Columns menu (the name column). */
  required?: boolean;
  defaultHidden?: boolean;
}

type Density = 'compact' | 'comfortable';

/**
 * The one table. Sticky header, sortable columns, column visibility, density, search and select
 * filters (`searchText`, `filters`), pages with rows-per-page (cursor lists load more from the
 * pager), row selection with a bulk action bar, skeleton/empty/error states, and optional
 * virtualization for long lists (set `virtualize` and give the table a `height`; it scrolls
 * instead of paging).
 *
 * Money and counts: put `tnum` and `align: 'right'` on the column. The caller owns data fetching.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  caption,
  loading,
  error,
  onRetry,
  empty,
  selectable,
  selectedIds,
  onSelectionChange,
  bulkActions,
  hasMore,
  onLoadMore,
  loadingMore,
  virtualize,
  height = 560,
  onRowClick,
  toolbar,
  defaultDensity = 'compact',
  className,
  searchText,
  searchPlaceholder,
  filters,
  pageSize = 25,
  noun,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  /** Screen-reader name for the table. */
  caption: string;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  /** Shown when there are no rows: pass an <EmptyState />. */
  empty?: ReactNode;
  selectable?: boolean;
  selectedIds?: ReadonlySet<string>;
  onSelectionChange?: (ids: Set<string>) => void;
  /** Buttons shown in the bar that replaces the toolbar while rows are selected. */
  bulkActions?: (ids: string[]) => ReactNode;
  hasMore?: boolean;
  onLoadMore?: () => void;
  loadingMore?: boolean;
  virtualize?: boolean;
  /** Scroll area height in px (virtualized tables) or max height (others). */
  height?: number;
  onRowClick?: (row: T) => void;
  /** Left side of the toolbar, next to Columns and density. */
  toolbar?: ReactNode;
  defaultDensity?: Density;
  className?: string;
  /** Text the built-in search box matches. Leave out when the page has its own search. */
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  /** Select filters over the loaded rows. */
  filters?: TableFilter<T>[];
  pageSize?: number;
  /** "templates", for the pager's count. */
  noun?: string;
}) {
  const [density, setDensity] = useState<Density>(defaultDensity);
  const [hidden, setHidden] = useState<Set<string>>(
    () => new Set(columns.filter((c) => c.defaultHidden).map((c) => c.id)),
  );
  const [sort, setSort] = useState<{ id: string; dir: 'asc' | 'desc' } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const visible = columns.filter((c) => !hidden.has(c.id));
  const selected = selectedIds ?? new Set<string>();
  const selectedCount = selected.size;

  const sorted = useMemo(() => {
    const col = sort && columns.find((c) => c.id === sort.id);
    if (!sort || !col?.sortValue) return rows;
    const get = col.sortValue;
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = get(a);
      const y = get(b);
      if (x == null && y == null) return 0;
      if (x == null) return 1;
      if (y == null) return -1;
      return (
        (typeof x === 'number' && typeof y === 'number'
          ? x - y
          : String(x).localeCompare(String(y))) * dir
      );
    });
  }, [rows, sort, columns]);

  const view = useTableView(sorted, { searchText, filters, pageSize, paginate: !virtualize });
  const shown = view.rows;

  const virtualizer = useVirtualizer({
    count: virtualize ? shown.length : 0,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => (density === 'compact' ? 40 : 52),
    overscan: 8,
  });

  const rowPad = density === 'compact' ? 'py-2' : 'py-3.5';
  const allSelected = shown.length > 0 && shown.every((r) => selected.has(rowKey(r)));
  const someSelected = shown.some((r) => selected.has(rowKey(r)));

  const toggleAll = () => {
    const next = new Set(selected);
    if (allSelected) shown.forEach((r) => next.delete(rowKey(r)));
    else shown.forEach((r) => next.add(rowKey(r)));
    onSelectionChange?.(next);
  };
  const toggleRow = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelectionChange?.(next);
  };

  const cellClass = (c: Column<T>) =>
    cn('px-3 align-middle', rowPad, c.align === 'right' && 'text-right', c.className);

  const renderRow = (row: T, style?: React.CSSProperties, index?: number) => {
    const id = rowKey(row);
    const isSelected = selected.has(id);
    return (
      <tr
        key={id}
        data-index={index}
        style={style}
        data-selected={isSelected || undefined}
        onClick={onRowClick ? () => onRowClick(row) : undefined}
        className={cn(
          'border-b transition-colors duration-[var(--duration-fast)] last:border-b-0 hover:bg-hover',
          isSelected && 'bg-accent-subtle hover:bg-accent-subtle',
          onRowClick && 'cursor-pointer',
        )}
      >
        {selectable && (
          <td className={cn('w-10 px-3 align-middle', rowPad)} onClick={(e) => e.stopPropagation()}>
            <Checkbox
              checked={isSelected}
              onCheckedChange={() => toggleRow(id)}
              aria-label="Select row"
            />
          </td>
        )}
        {visible.map((c) => (
          <td key={c.id} className={cellClass(c)}>
            {c.cell(row)}
          </td>
        ))}
      </tr>
    );
  };

  const colSpan = visible.length + (selectable ? 1 : 0);
  const items = virtualize ? virtualizer.getVirtualItems() : [];
  const firstItem = items[0];
  const lastItem = items[items.length - 1];
  const padTop = virtualize && firstItem ? firstItem.start : 0;
  const padBottom = virtualize && lastItem ? virtualizer.getTotalSize() - lastItem.end : 0;

  return (
    <div className={cn('min-w-0 max-w-full rounded-lg border bg-surface', className)}>
      {/* Toolbar, or the bulk bar once rows are selected. */}
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
        {selectedCount > 0 ? (
          <>
            <div className="flex flex-wrap items-center gap-2" role="status">
              <span className="tnum text-sm font-medium">{selectedCount} selected</span>
              {bulkActions?.([...selected])}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onSelectionChange?.(new Set())}
              aria-label="Clear selection"
            >
              <X aria-hidden /> Clear
            </Button>
          </>
        ) : (
          <>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {toolbar}
              <TableToolbar
                view={view}
                rows={sorted}
                searchPlaceholder={searchPlaceholder}
                className="min-w-0 flex-1"
              />
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={density === 'compact' ? 'Use roomy rows' : 'Use compact rows'}
                aria-pressed={density === 'comfortable'}
                onClick={() => setDensity((d) => (d === 'compact' ? 'comfortable' : 'compact'))}
              >
                <Rows3 aria-hidden />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <Columns3 aria-hidden /> Columns
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Show columns</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {columns
                    .filter((c) => !c.required)
                    .map((c) => (
                      <DropdownMenuCheckboxItem
                        key={c.id}
                        checked={!hidden.has(c.id)}
                        onSelect={(e) => e.preventDefault()}
                        onCheckedChange={(on) =>
                          setHidden((h) => {
                            const next = new Set(h);
                            if (on) next.delete(c.id);
                            else next.add(c.id);
                            return next;
                          })
                        }
                      >
                        {c.header}
                      </DropdownMenuCheckboxItem>
                    ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </>
        )}
      </div>

      {error ? (
        <ErrorState error={error} onRetry={onRetry} compact />
      ) : (
        <div
          ref={scrollRef}
          className="overflow-auto"
          style={virtualize ? { height } : { maxHeight: height * 2 }}
          tabIndex={0}
          role="region"
          aria-label={caption}
        >
          <table className="w-full min-w-max border-collapse text-sm">
            <caption className="sr-only">{caption}</caption>
            <thead className="sticky top-0 z-10 bg-surface">
              <tr className="border-b text-left text-xs font-medium text-muted-foreground">
                {selectable && (
                  <th scope="col" className="w-10 px-3 py-2">
                    <Checkbox
                      checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                      onCheckedChange={toggleAll}
                      aria-label="Select all rows on this page"
                    />
                  </th>
                )}
                {visible.map((c) => {
                  const active = sort?.id === c.id;
                  const dir = active ? sort?.dir : undefined;
                  return (
                    <th
                      key={c.id}
                      scope="col"
                      aria-sort={dir ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}
                      className={cn(
                        'px-3 py-2 font-medium',
                        c.align === 'right' && 'text-right',
                        c.className,
                      )}
                    >
                      {c.sortValue ? (
                        <button
                          type="button"
                          className="-mx-1 inline-flex items-center gap-1 rounded-xs px-1 hover:text-foreground"
                          onClick={() =>
                            setSort((s) =>
                              s?.id !== c.id
                                ? { id: c.id, dir: 'asc' }
                                : s.dir === 'asc'
                                  ? { id: c.id, dir: 'desc' }
                                  : null,
                            )
                          }
                        >
                          {c.header}
                          {active ? (
                            dir === 'asc' ? (
                              <ArrowUp className="size-3" aria-hidden />
                            ) : (
                              <ArrowDown className="size-3" aria-hidden />
                            )
                          ) : (
                            <ChevronsUpDown className="size-3 opacity-50" aria-hidden />
                          )}
                        </button>
                      ) : (
                        c.header
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }, (_, i) => (
                  <tr key={i} className="border-b last:border-b-0">
                    <td colSpan={colSpan} className={cn('px-3', rowPad)}>
                      <Skeleton className="h-4 w-full" />
                    </td>
                  </tr>
                ))
              ) : shown.length === 0 ? (
                <tr>
                  <td colSpan={colSpan}>
                    {view.active ? (
                      <EmptyState variant="filtered" onClearFilters={view.clear} compact />
                    ) : (
                      empty
                    )}
                  </td>
                </tr>
              ) : virtualize ? (
                <>
                  {padTop > 0 && (
                    <tr aria-hidden>
                      <td colSpan={colSpan} style={{ height: padTop }} />
                    </tr>
                  )}
                  {items.map((v) => {
                    const row = shown[v.index];
                    return row === undefined ? null : renderRow(row, undefined, v.index);
                  })}
                  {padBottom > 0 && (
                    <tr aria-hidden>
                      <td colSpan={colSpan} style={{ height: padBottom }} />
                    </tr>
                  )}
                </>
              ) : (
                shown.map((r) => renderRow(r))
              )}
            </tbody>
          </table>
        </div>
      )}

      {virtualize ? (
        <div className="flex items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
          <span className="tnum" role="status">
            {loading ? 'Loading…' : `${shown.length} shown${hasMore ? ', more available' : ''}`}
          </span>
          {hasMore && (
            <Button variant="secondary" size="sm" onClick={onLoadMore} loading={loadingMore}>
              Load more
            </Button>
          )}
        </div>
      ) : (
        !loading && (
          <TablePagination
            view={view}
            hasMore={hasMore}
            onLoadMore={onLoadMore}
            loadingMore={loadingMore}
            noun={noun}
          />
        )
      )}
    </div>
  );
}
