import { Lock, MessageCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { BRAND } from '@/lib/brand';

/**
 * Form on one side, a quiet product panel on the other (hidden on small screens). The auth pages
 * still use Card for their content; the wrapper below flattens those cards so the form sits
 * directly on the page instead of a box inside a box.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <main className="flex flex-col px-6 py-8 sm:px-10">
        {/* TODO(branding): partner logo and name plug in here, through lib/brand.ts. */}
        <div className="flex items-center gap-2 text-base font-semibold">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-on-primary">
            <MessageCircle className="size-4" aria-hidden />
          </span>
          {BRAND.name}
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm [&_[data-slot=card-title]]:text-xl [&_[data-slot=card-title]]:font-semibold [&_[data-slot=card]]:gap-5 [&_[data-slot=card]]:border-0 [&_[data-slot=card]]:bg-transparent [&_[data-slot=card]]:py-0 [&_[data-slot^=card-]]:px-0">
            {children}
          </div>
        </div>
        <p className="text-xs text-subtle-foreground">
          Your messages and contacts stay inside your workspace.
        </p>
      </main>

      <aside
        aria-hidden
        className="hidden flex-col justify-center border-l bg-surface px-12 lg:flex xl:px-20"
      >
        <h2 className="max-w-md text-2xl font-semibold tracking-tight">
          One inbox for every customer conversation.
        </h2>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Reply together, send approved broadcasts with consent on record, and let flows handle the
          routine questions.
        </p>

        {/* A static sketch of the inbox: a customer, a reply, and a note only the team sees. */}
        <div className="mt-8 grid max-w-md gap-2 rounded-xl border bg-background p-4">
          <div className="max-w-[80%] justify-self-start rounded-lg border bg-bubble-in px-3 py-2 text-sm">
            Can I pay by UPI on delivery?
          </div>
          <div className="max-w-[80%] justify-self-end rounded-lg bg-bubble-out px-3 py-2 text-sm">
            Yes, the rider carries a QR code.
          </div>
          <div className="max-w-[80%] justify-self-end rounded-lg border border-dashed border-warning bg-bubble-note px-3 py-2 text-sm text-bubble-note-foreground">
            <span className="mb-0.5 flex items-center gap-1 text-xs font-medium">
              <Lock className="size-3" /> Only your team sees this
            </span>
            Check if the rider has change.
          </div>
        </div>
      </aside>
    </div>
  );
}
