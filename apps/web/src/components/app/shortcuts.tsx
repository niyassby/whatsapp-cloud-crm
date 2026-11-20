'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { KeyboardShortcutHint } from '@/components/patterns/stepper';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

/** "g" then a letter jumps to a page. Only active when no text field has focus. */
export const GO_SHORTCUTS: { key: string; href: string; label: string }[] = [
  { key: 'i', href: '/inbox', label: 'Inbox' },
  { key: 'c', href: '/contacts', label: 'Contacts' },
  { key: 't', href: '/templates', label: 'Templates' },
  { key: 'd', href: '/dashboard', label: 'Dashboard' },
  { key: 'w', href: '/wallet', label: 'Wallet' },
  { key: 's', href: '/settings', label: 'Settings' },
];

const isTyping = (el: EventTarget | null) => {
  if (!(el instanceof HTMLElement)) return false;
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
};

/**
 * Global keys: Ctrl/Cmd+K opens the palette (works while typing, like every app), "?" opens the
 * shortcut list, and "g" then a letter navigates. Chords never fire inside inputs or while a dialog
 * is open, so they cannot collide with typing a message.
 */
export function useGlobalShortcuts({
  onPalette,
  onShortcuts,
  allowed,
}: {
  onPalette: () => void;
  onShortcuts: () => void;
  /** Hrefs this person may open (the chords respect permissions). */
  allowed: (href: string) => boolean;
}) {
  const router = useRouter();
  const pendingG = useRef<number | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onPalette();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      if (document.querySelector('[role="dialog"]')) return;

      if (e.key === '?') {
        e.preventDefault();
        onShortcuts();
        return;
      }
      if (pendingG.current && Date.now() - pendingG.current < 1500) {
        const target = GO_SHORTCUTS.find((s) => s.key === e.key.toLowerCase());
        pendingG.current = null;
        if (target && allowed(target.href)) {
          e.preventDefault();
          router.push(target.href);
        }
        return;
      }
      pendingG.current = e.key === 'g' ? Date.now() : null;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onPalette, onShortcuts, allowed, router]);
}

function Row({ label, keys }: { label: string; keys: string[] }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5 text-sm">
      <span>{label}</span>
      <span className="flex items-center gap-1">
        {keys.map((k, i) => (
          <span key={`${k}-${i}`} className="flex items-center gap-1">
            {i > 0 && <span className="text-xs text-subtle-foreground">then</span>}
            <KeyboardShortcutHint keys={[k]} />
          </span>
        ))}
      </span>
    </div>
  );
}

export function ShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>
            Page shortcuts only work when you are not typing in a field.
          </DialogDescription>
        </DialogHeader>
        <div className="divide-y">
          <div className="pb-2">
            <Row label="Search and jump to anything" keys={['Ctrl K']} />
            <Row label="Show this list" keys={['?']} />
            <Row label="Close a dialog or menu" keys={['Esc']} />
          </div>
          <div className="pt-2">
            {GO_SHORTCUTS.map((s) => (
              <Row key={s.key} label={`Go to ${s.label}`} keys={['G', s.key.toUpperCase()]} />
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
