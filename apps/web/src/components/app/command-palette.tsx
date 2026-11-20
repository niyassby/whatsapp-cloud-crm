'use client';

import { Permission } from '@wacrm/shared';
import {
  FilePlus2,
  Megaphone,
  MessageSquarePlus,
  Moon,
  Monitor,
  Sun,
  UserRound,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ComponentType } from 'react';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@/components/ui/command';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { contactLabel, useContacts } from '@/lib/contacts';
import { MAIN_NAV, SETTINGS_GROUPS } from '@/lib/navigation';
import { useMe } from '@/lib/queries';
import { GO_SHORTCUTS } from './shortcuts';

interface Action {
  label: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
  permission?: Permission;
}

const ACTIONS: Action[] = [
  {
    label: 'Create a template',
    href: '/templates/new',
    icon: FilePlus2,
    permission: Permission.TEMPLATES_MANAGE,
  },
  {
    label: 'Create a campaign',
    href: '/campaigns/new',
    icon: Megaphone,
    permission: Permission.CAMPAIGNS_MANAGE,
  },
  {
    label: 'Start a new conversation (pick a contact)',
    href: '/contacts',
    icon: MessageSquarePlus,
  },
];

const EXTRA_PAGES: { label: string; href: string; permission?: Permission }[] = [
  { label: 'Reports', href: '/reports', permission: Permission.ANALYTICS_READ },
  { label: 'Ad attribution', href: '/dashboard/ads', permission: Permission.ANALYTICS_READ },
  { label: 'Segments', href: '/contacts/segments' },
  { label: 'Drip sequences', href: '/campaigns/drips', permission: Permission.CAMPAIGNS_MANAGE },
];

/** Debounces a value so each keystroke does not search contacts. */
function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * Jump to any page, search contacts, start common tasks, switch theme. Everything is filtered by
 * the person's permissions, so the palette never offers a page that would be refused.
 */
export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const me = useMe();
  const [query, setQuery] = useState('');
  const q = useDebounced(query.trim(), 250);
  const can = (p?: Permission) => !p || Boolean(me.data?.permissions.includes(p));
  const canContacts = can(Permission.CONTACTS_READ);

  const contacts = useContacts({ q: q.length >= 2 && canContacts ? q : undefined });
  const found =
    q.length >= 2 && canContacts ? (contacts.data?.pages[0]?.items ?? []).slice(0, 5) : [];

  const go = (href: string) => {
    onOpenChange(false);
    setQuery('');
    router.push(href);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) setQuery('');
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="top-[16%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl"
      >
        <DialogTitle className="sr-only">Search or jump to</DialogTitle>
        <DialogDescription className="sr-only">
          Type to find a page, a contact or an action.
        </DialogDescription>
        <Command>
          <CommandInput
            placeholder="Search pages, contacts, actions…"
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            <CommandEmpty>Nothing found.</CommandEmpty>

            {found.length > 0 && (
              <CommandGroup heading="Contacts">
                {found.map((c) => (
                  <CommandItem
                    key={c.id}
                    // cmdk filters by this text; including the query keeps server matches visible.
                    value={`contact ${c.id} ${contactLabel(c)} ${q}`}
                    onSelect={() => go(`/contacts/${c.id}`)}
                  >
                    <UserRound aria-hidden />
                    <span data-user-text dir="auto" className="truncate">
                      {contactLabel(c)}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            <CommandGroup heading="Pages">
              {MAIN_NAV.filter((n) => can(n.permission)).map((n) => {
                const chord = GO_SHORTCUTS.find((s) => s.href === n.href);
                return (
                  <CommandItem key={n.href} value={`page ${n.label}`} onSelect={() => go(n.href)}>
                    <n.icon aria-hidden />
                    {n.label}
                    {chord && <CommandShortcut>G {chord.key.toUpperCase()}</CommandShortcut>}
                  </CommandItem>
                );
              })}
              {EXTRA_PAGES.filter((p) => can(p.permission)).map((p) => (
                <CommandItem key={p.href} value={`page ${p.label}`} onSelect={() => go(p.href)}>
                  <span className="size-4" aria-hidden />
                  {p.label}
                </CommandItem>
              ))}
              {SETTINGS_GROUPS.flatMap((g) =>
                g.items
                  .filter((i) => can(i.permission))
                  .map((i) => (
                    <CommandItem
                      key={i.href}
                      value={`settings ${g.title} ${i.label}`}
                      onSelect={() => go(i.href)}
                    >
                      <span className="size-4" aria-hidden />
                      Settings: {i.label}
                    </CommandItem>
                  )),
              )}
            </CommandGroup>

            <CommandGroup heading="Actions">
              {ACTIONS.filter((a) => can(a.permission)).map((a) => (
                <CommandItem key={a.href} value={`action ${a.label}`} onSelect={() => go(a.href)}>
                  <a.icon aria-hidden />
                  {a.label}
                </CommandItem>
              ))}
            </CommandGroup>

            <CommandGroup heading="Theme">
              {(
                [
                  ['light', 'Light theme', Sun],
                  ['dark', 'Dark theme', Moon],
                  ['system', 'Match system theme', Monitor],
                ] as const
              ).map(([value, label, Icon]) => (
                <CommandItem
                  key={value}
                  value={`theme ${label}`}
                  onSelect={() => {
                    setTheme(value);
                    onOpenChange(false);
                  }}
                >
                  <Icon aria-hidden />
                  {label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
