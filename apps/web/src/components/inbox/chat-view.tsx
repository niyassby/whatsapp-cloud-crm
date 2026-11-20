'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ConversationDto } from '@wacrm/shared';
import { ArrowDown, ArrowLeft, PanelRight } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { initials } from '@/components/app/user-menu';
import { useRealtime } from '@/components/realtime-provider';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import {
  applyConversationUpdate,
  contactSubtitle,
  dayLabel,
  displayWaId,
  useMessages,
} from '@/lib/inbox';
import { useTimezone } from '@/lib/use-timezone';
import { CallActions } from './call-actions';
import { Composer } from './composer';
import { MessageBubble } from './message-bubble';

export function ChatView({
  conversation,
  onBack,
  onOpenDetails,
}: {
  conversation: ConversationDto;
  onBack: () => void;
  /** Opens the details panel as a sheet where it is not shown beside the thread. */
  onOpenDetails?: () => void;
}) {
  const queryClient = useQueryClient();
  const tz = useTimezone();
  const messagesQuery = useMessages(conversation.id);
  const typing = useRealtime((s) => s.typing[conversation.id]);
  const [unseenBelow, setUnseenBelow] = useState(false);

  // Oldest first for display.
  const messages = useMemo(
    () => [...(messagesQuery.data?.pages.flatMap((p) => p.items) ?? [])].reverse(),
    [messagesQuery.data],
  );

  const markRead = useMutation({
    mutationFn: () =>
      api<ConversationDto>(`/inbox/conversations/${conversation.id}/read`, { method: 'POST' }),
    onSuccess: (updated) => applyConversationUpdate(queryClient, updated),
  });

  // Viewing the conversation clears its unread count, including for messages arriving now.
  const { mutate: read } = markRead;
  const unread = conversation.unreadCount;
  useEffect(() => {
    if (unread > 0 && document.visibilityState === 'visible') read();
  }, [unread, read]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const newest = messages.at(-1)?.id;
  const stickToBottom = useRef(true);
  const firstRender = useRef(true);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    // Follow new messages only if already at the bottom, so reading history is not interrupted;
    // otherwise say there is something new, and let the person choose to jump.
    if (stickToBottom.current) el.scrollTop = el.scrollHeight;
    else if (!firstRender.current) setUnseenBelow(true);
    if (newest) firstRender.current = false;
  }, [newest]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    if (stickToBottom.current) setUnseenBelow(false);
  };

  const jumpToLatest = () => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    setUnseenBelow(false);
  };

  /** Keep the viewport on the same message while older ones load above it. */
  const loadOlder = async () => {
    const el = scrollRef.current;
    const before = el?.scrollHeight ?? 0;
    await messagesQuery.fetchNextPage();
    requestAnimationFrame(() => {
      if (el) el.scrollTop += el.scrollHeight - before;
    });
  };

  const name = conversation.contact.name ?? (displayWaId(conversation.contact.waId) || 'Visitor');

  return (
    <section className="flex min-w-0 flex-1 flex-col" aria-label="Conversation">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-surface px-3">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label="Back to conversations"
          onClick={onBack}
        >
          <ArrowLeft aria-hidden />
        </Button>
        <Avatar className="size-8 shrink-0">
          <AvatarFallback className="text-xs">{initials(name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <h2 data-user-text dir="auto" className="truncate text-sm font-semibold">
            {name}
          </h2>
          <p className="truncate text-xs text-muted-foreground">{contactSubtitle(conversation)}</p>
        </div>
        {conversation.status === 'closed' && <Badge variant="secondary">Closed</Badge>}
        <CallActions conversation={conversation} />
        {onOpenDetails && (
          <Button
            variant="ghost"
            size="icon"
            className="xl:hidden"
            aria-label="Open details"
            onClick={onOpenDetails}
          >
            <PanelRight aria-hidden />
          </Button>
        )}
      </header>

      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={onScroll}
          className="flex h-full flex-col gap-1 overflow-y-auto bg-background p-4"
          role="log"
          aria-live="polite"
          aria-label="Messages"
        >
          {messagesQuery.hasNextPage && (
            <Button
              variant="secondary"
              size="sm"
              className="mb-2 self-center"
              loading={messagesQuery.isFetchingNextPage}
              onClick={() => void loadOlder()}
            >
              Load earlier messages
            </Button>
          )}
          {messagesQuery.isPending && (
            <div className="grid gap-3">
              <Skeleton className="h-10 w-2/5" />
              <Skeleton className="h-14 w-1/2 self-end justify-self-end" />
              <Skeleton className="h-10 w-1/3" />
            </div>
          )}
          {messages.map((message, i) => {
            const day = dayLabel(message.createdAt, tz);
            const previous = messages[i - 1];
            const showDay = !previous || dayLabel(previous.createdAt, tz) !== day;
            return (
              <div key={message.id} className="contents">
                {showDay && (
                  <div className="my-2 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="h-px flex-1 bg-border" aria-hidden />
                    {day}
                    <span className="h-px flex-1 bg-border" aria-hidden />
                  </div>
                )}
                <MessageBubble message={message} />
              </div>
            );
          })}
          {typing?.length ? (
            <p className="mt-1 text-xs italic text-muted-foreground">
              {typing.map((t) => t.name).join(', ')} {typing.length > 1 ? 'are' : 'is'} typing…
            </p>
          ) : null}
        </div>
        {unseenBelow && (
          <Button
            size="sm"
            className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full shadow-overlay"
            onClick={jumpToLatest}
          >
            <ArrowDown aria-hidden /> New messages
          </Button>
        )}
      </div>

      <Composer conversation={conversation} />
    </section>
  );
}
