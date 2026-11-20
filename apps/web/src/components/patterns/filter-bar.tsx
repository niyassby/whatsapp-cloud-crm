'use client';

import { Bookmark, Check, Search, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface FilterChip {
  /** Stable key. */
  id: string;
  /** "Consent: Opted in" */
  label: string;
  onRemove: () => void;
}

/**
 * Search box, filter controls (pass selects and menus as children) and the active filters as
 * removable chips with "Clear filters". Controlled: the page owns the filter state.
 */
export function FilterBar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search',
  searchLabel = 'Search',
  chips = [],
  onClear,
  children,
  trailing,
  className,
}: {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchLabel?: string;
  chips?: FilterChip[];
  onClear?: () => void;
  /** Filter dropdowns. */
  children?: ReactNode;
  /** Right edge: SavedViewMenu, counts. */
  trailing?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('grid gap-2', className)}>
      <div className="flex flex-wrap items-center gap-2">
        {onSearchChange && (
          <div className="relative min-w-52 flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-subtle-foreground"
              aria-hidden
            />
            <Input
              type="search"
              value={search ?? ''}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchLabel}
              className="pl-8"
            />
          </div>
        )}
        {children}
        {trailing && <div className="ml-auto flex items-center gap-2">{trailing}</div>}
      </div>
      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Active filters">
          {chips.map((c) => (
            <span
              key={c.id}
              className="inline-flex items-center gap-1 rounded-md bg-accent-subtle py-0.5 pr-0.5 pl-2 text-xs font-medium text-primary"
            >
              {c.label}
              <button
                type="button"
                onClick={c.onRemove}
                aria-label={`Remove filter ${c.label}`}
                className="inline-flex size-5 items-center justify-center rounded-xs hover:bg-primary/10"
              >
                <X className="size-3" aria-hidden />
              </button>
            </span>
          ))}
          {onClear && (
            <Button variant="link" size="xs" onClick={onClear}>
              Clear filters
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export interface SavedView {
  id: string;
  name: string;
}

/** A menu of saved views (segments) with the current one ticked, and an optional "Save current". */
export function SavedViewMenu({
  views,
  activeId,
  onSelect,
  onSave,
  label = 'Saved views',
}: {
  views: SavedView[];
  activeId?: string | null;
  /** null selects "All". */
  onSelect: (id: string | null) => void;
  /** Shown when the current filters are not yet a view. */
  onSave?: () => void;
  label?: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="sm">
          <Bookmark aria-hidden /> {label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuLabel>{label}</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => onSelect(null)}>
          <span className="flex-1">Everyone</span>
          {!activeId && <Check className="size-4" aria-hidden />}
        </DropdownMenuItem>
        {views.map((v) => (
          <DropdownMenuItem key={v.id} onSelect={() => onSelect(v.id)}>
            <span className="flex-1 truncate">{v.name}</span>
            {activeId === v.id && <Check className="size-4" aria-hidden />}
          </DropdownMenuItem>
        ))}
        {onSave && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onSave}>Save current filters…</DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
