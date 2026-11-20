'use client';

import { MessagesSquare } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useState } from 'react';
import { ChatView } from '@/components/inbox/chat-view';
import { ConversationList } from '@/components/inbox/conversation-list';
import { DetailsPanel } from '@/components/inbox/details-panel';
import { EmptyState, ErrorState } from '@/components/patterns/states';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { useConversation } from '@/lib/inbox';
import { cn } from '@/lib/utils';

/**
 * The inbox is a workbench: conversation list, thread and details side by side. Below the widest
 * breakpoint the details open as a sheet from the thread header; on a phone the list and the
 * thread are separate screens.
 */
export default function InboxPage() {
  const router = useRouter();
  const selectedId = useSearchParams().get('c');
  const conversation = useConversation(selectedId);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const select = useCallback(
    (id: string | null) => router.replace(id ? `/inbox?c=${id}` : '/inbox', { scroll: false }),
    [router],
  );

  return (
    // The shell gives the inbox the whole content area (no padding).
    <div className="flex h-full min-h-0">
      <div
        className={cn(
          'w-full shrink-0 border-r bg-surface md:flex md:w-80 md:flex-col',
          selectedId ? 'hidden' : 'flex flex-col',
        )}
      >
        <ConversationList selectedId={selectedId} onSelect={select} />
      </div>

      {selectedId && conversation.data ? (
        <>
          <ChatView
            key={selectedId}
            conversation={conversation.data}
            onBack={() => select(null)}
            onOpenDetails={() => setDetailsOpen(true)}
          />
          <div className="hidden w-72 shrink-0 overflow-y-auto border-l bg-surface xl:block">
            <DetailsPanel conversation={conversation.data} />
          </div>
          <Sheet open={detailsOpen} onOpenChange={setDetailsOpen}>
            <SheetContent
              side="right"
              className="w-80 max-w-[90vw] gap-0 overflow-y-auto xl:hidden"
            >
              <SheetTitle className="sr-only">Conversation details</SheetTitle>
              <SheetDescription className="sr-only">
                Contact, assignment, status and labels
              </SheetDescription>
              <DetailsPanel conversation={conversation.data} />
            </SheetContent>
          </Sheet>
        </>
      ) : selectedId && conversation.isPending ? (
        <div className="flex flex-1 flex-col gap-3 p-4" aria-busy>
          <Skeleton className="h-10 w-1/3" />
          <Skeleton className="h-12 w-1/2" />
          <Skeleton className="h-12 w-2/5 self-end" />
        </div>
      ) : selectedId && conversation.isError ? (
        <div className="flex-1">
          <ErrorState
            error={conversation.error}
            title="This conversation could not be opened"
            onRetry={() => void conversation.refetch()}
          />
          <div className="flex justify-center">
            <Button variant="secondary" size="sm" onClick={() => select(null)}>
              Back to the list
            </Button>
          </div>
        </div>
      ) : (
        <div className="hidden flex-1 md:flex md:items-center md:justify-center">
          <EmptyState
            icon={MessagesSquare}
            title="Your shared inbox"
            description="Pick a conversation to reply. New WhatsApp messages appear here live."
            action={
              <Button variant="secondary" size="sm" asChild>
                <Link href="/settings/whatsapp">Manage numbers</Link>
              </Button>
            }
          />
        </div>
      )}
    </div>
  );
}
