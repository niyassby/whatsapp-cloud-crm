'use client';

import { useVirtualizer } from '@tanstack/react-virtual';
import { CHANNEL_LABELS, type ConversationDto } from '@wacrm/shared';
import { Lock, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { initials } from '@/components/app/user-menu';
import { EmptyState, ErrorState } from '@/components/patterns/states';
import { useRealtime } from '@/components/realtime-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  type ConversationFilter,
  type ConversationStatusFilter,
  displayWaId,
  isWindowOpen,
  shortTime,
  useConversations,
} from '@/lib/inbox';
import { useTimezone } from '@/lib/use-timezone';
import { cn } from '@/lib/utils';

const FILTERS: { value: ConversationFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'mine', label: 'Mine' },
  { value: 'unassigned', label: 'Unassigned' },
];
const ROW_HEIGHT = 80;

const nameOf = (c: ConversationDto) =>
  c.contact.name ?? (c.contact.waId ? displayWaId(c.contact.waId) : 'Visitor');

export function ConversationList({
  selectedId,
  onSelect,
}: {
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const [filter, setFilter] = useState<ConversationFilter>('all');
  const [status, setStatus] = useState<ConversationStatusFilter>('open');
  const [find, setFind] = useState('');
  const tz = useTimezone();
  const query = useConversations(filter, status);
  const connected = useRealtime((s) => s.connected);
  const all = useMemo(() => query.data?.pages.flatMap((p) => p.items) ?? [], [query.data]);
  // The API has no conversation search yet, so this narrows what is already loaded.
  const items = useMemo(() => {
    const q = find.trim().toLowerCase();
    if (!q) return all;
    return all.filter((c) =>
      `${nameOf(c)} ${c.contact.waId ?? ''} ${c.lastMessagePreview ?? ''}`
        .toLowerCase()
        .includes(q),
    );
  }, [all, find]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
  });
  const virtualRows = virtualizer.getVirtualItems();
  const lastIndex = virtualRows.at(-1)?.index;

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query;
  useEffect(() => {
    if (
      lastIndex !== undefined &&
      lastIndex >= items.length - 5 &&
      hasNextPage &&
      !isFetchingNextPage
    ) {
      void fetchNextPage();
    }
  }, [lastIndex, items.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <>
      <div className="grid gap-2.5 border-b p-3">
        <div className="flex items-center justify-between">
          <h1 className="text-base font-semibold">Inbox</h1>
          <span
            className="flex items-center gap-1.5 text-xs text-muted-foreground"
            title={connected ? 'Receiving updates live' : 'Reconnecting'}
          >
            <span
              className={cn('size-2 rounded-full', connected ? 'bg-success' : 'bg-warning')}
              aria-hidden
            />
            {connected ? 'Live' : 'Reconnecting'}
          </span>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-subtle-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder="Find in this list"
            aria-label="Find in this list"
            className="pl-8"
          />
        </div>

        <div
          className="grid grid-cols-3 gap-0.5 rounded-md bg-muted p-0.5"
          role="group"
          aria-label="Filter conversations"
        >
          {FILTERS.map((f) => (
            <Button
              key={f.value}
              size="sm"
              variant="ghost"
              className={cn('h-7', filter === f.value && 'bg-surface shadow-none hover:bg-surface')}
              aria-pressed={filter === f.value}
              onClick={() => setFilter(f.value)}
            >
              {f.label}
            </Button>
          ))}
        </div>
        <div className="flex gap-1" role="group" aria-label="Filter by status">
          {(['open', 'closed'] as const).map((s) => (
            <Button
              key={s}
              size="xs"
              className="capitalize"
              variant={status === s ? 'secondary' : 'ghost'}
              aria-pressed={status === s}
              onClick={() => setStatus(s)}
            >
              {s}
            </Button>
          ))}
        </div>
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        {query.isPending ? (
          <div className="grid gap-px">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex gap-3 border-b p-3">
                <Skeleton className="size-9 shrink-0 rounded-full" />
                <div className="grid flex-1 gap-1.5">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3.5 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} compact />
        ) : items.length === 0 ? (
          find ? (
            <EmptyState variant="filtered" onClearFilters={() => setFind('')} compact />
          ) : (
            <EmptyState
              title={status === 'closed' ? 'No closed conversations' : 'No conversations here yet'}
              description={
                status === 'closed'
                  ? 'Conversations you close are kept here.'
                  : 'New WhatsApp messages from customers show up here, live.'
              }
              compact
            />
          )
        ) : (
          <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
            {virtualRows.map((row) => {
              const conversation = items[row.index]!;
              return (
                <div
                  key={conversation.id}
                  className="absolute top-0 left-0 w-full"
                  style={{ height: row.size, transform: `translateY(${row.start}px)` }}
                >
                  <Row
                    conversation={conversation}
                    selected={conversation.id === selectedId}
                    onSelect={onSelect}
                    tz={tz}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

function Row({
  conversation: c,
  selected,
  onSelect,
  tz,
}: {
  conversation: ConversationDto;
  selected: boolean;
  onSelect: (id: string) => void;
  tz: string;
}) {
  const typing = useRealtime((s) => s.typing[c.id]?.[0]?.name);
  const name = nameOf(c);
  return (
    <button
      type="button"
      onClick={() => onSelect(c.id)}
      aria-current={selected ? 'true' : undefined}
      className={cn(
        'flex h-full w-full items-center gap-3 border-b px-3 text-left transition-colors duration-[var(--duration-fast)] hover:bg-hover',
        selected && 'bg-accent-subtle hover:bg-accent-subtle',
      )}
    >
      {/* Plain element, not <Avatar>: rows mount and unmount while scrolling. */}
      <span
        aria-hidden
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs text-muted-foreground"
      >
        {initials(name)}
      </span>
      <span className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-0.5">
        <span className="flex items-center gap-2">
          <span
            data-user-text
            dir="auto"
            className={cn('truncate text-sm', c.unreadCount > 0 ? 'font-semibold' : 'font-medium')}
          >
            {name}
          </span>
          {c.channel.kind !== 'whatsapp' && (
            <Badge variant="secondary" className="shrink-0">
              {CHANNEL_LABELS[c.channel.kind]}
            </Badge>
          )}
          <span className="tnum ml-auto shrink-0 text-xs text-muted-foreground">
            {shortTime(c.lastMessageAt, tz)}
          </span>
        </span>
        <span className="flex items-center gap-2">
          <span
            data-user-text
            dir="auto"
            className={cn(
              'min-h-5 truncate text-sm leading-5',
              c.unreadCount > 0 ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            {typing ? `${typing} is typing…` : (c.lastMessagePreview ?? '')}
          </span>
          {c.unreadCount > 0 && (
            <Badge className="tnum ml-auto h-5 min-w-5 shrink-0 justify-center rounded-full bg-primary px-1.5 text-on-primary">
              <span className="sr-only">Unread messages: </span>
              {c.unreadCount}
            </Badge>
          )}
        </span>
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="truncate">{c.assignee?.name ?? 'Unassigned'}</span>
          {c.slaBreached && c.awaitingReplySince && (
            <Badge variant="danger" className="shrink-0">
              Overdue
            </Badge>
          )}
          {!isWindowOpen(c) && (
            <span className="ml-auto flex shrink-0 items-center gap-1">
              <Lock className="size-3" aria-hidden /> Window closed
            </span>
          )}
        </span>
      </span>
    </button>
  );
}
