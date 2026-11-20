'use client';

import type { MeResponse } from '@wacrm/shared';
import {
  CircleHelp,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { Money } from '@/components/patterns/money-time';
import { KeyboardShortcutHint } from '@/components/patterns/stepper';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { BRAND } from '@/lib/brand';
import { isActivePath, MAIN_NAV } from '@/lib/navigation';
import { Permission } from '@wacrm/shared';
import { useCan } from '@/lib/queries';
import { useWallet } from '@/lib/wallet';
import { cn } from '@/lib/utils';
import { OrgSwitcher } from './org-switcher';

const STORAGE_KEY = 'wacrm.sidebar.collapsed';

/** Collapsed state is a per-browser convenience, so localStorage is fine (it is not a secret). */
export function useSidebarCollapsed(): [boolean, () => void] {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(STORAGE_KEY) === '1');
    } catch {
      // Blocked storage: stay expanded.
    }
  }, []);
  const toggle = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem(STORAGE_KEY, c ? '0' : '1');
      } catch {
        // ignore
      }
      return !c;
    });
  return [collapsed, toggle];
}

function Item({
  href,
  label,
  icon: Icon,
  collapsed,
  active,
  onNavigate,
  children,
}: {
  href: string;
  label: string;
  icon: typeof Settings;
  collapsed: boolean;
  active: boolean;
  onNavigate?: () => void;
  children?: ReactNode;
}) {
  const link = (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      aria-label={collapsed ? label : undefined}
      onClick={onNavigate}
      className={cn(
        'flex h-8 items-center gap-2.5 rounded-md px-2.5 text-sm text-muted-foreground transition-colors duration-[var(--duration-fast)] hover:bg-hover hover:text-foreground pointer-coarse:h-10',
        active &&
          'bg-accent-subtle font-medium text-primary hover:bg-accent-subtle hover:text-primary',
        collapsed && 'justify-center px-0',
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      {!collapsed && <span className="truncate">{label}</span>}
      {!collapsed && children}
    </Link>
  );
  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

function WalletBalance() {
  const canRead = useCan(Permission.WALLET_READ);
  const wallet = useWallet(canRead);
  if (!wallet.data) return null;
  return (
    <span
      className={cn(
        'ml-auto text-xs',
        wallet.data.lowBalance ? 'font-medium text-danger' : 'text-subtle-foreground',
      )}
    >
      <Money micros={wallet.data.availableMicros} currency={wallet.data.currency} />
    </span>
  );
}

/**
 * The workspace navigation. Items the person's role cannot use are left out, not greyed.
 * Used by the desktop rail (collapsible) and the mobile drawer.
 */
export function Sidebar({
  me,
  collapsed = false,
  onToggleCollapsed,
  onOpenPalette,
  onOpenShortcuts,
  onNavigate,
}: {
  me: MeResponse | undefined;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  onOpenPalette: () => void;
  onOpenShortcuts: () => void;
  /** The drawer closes itself after a link is chosen. */
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const allowed = (p?: Permission) => !p || me?.permissions.includes(p);
  const items = MAIN_NAV.filter((n) => allowed(n.permission));

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* TODO(branding): partner logo and name plug in here, through lib/brand.ts. */}
      <div
        className={cn(
          'flex h-14 shrink-0 items-center gap-2 px-3',
          collapsed && 'justify-center px-0',
        )}
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-on-primary">
          <MessageCircle className="size-4" aria-hidden />
        </span>
        {!collapsed && <span className="truncate text-sm font-semibold">{BRAND.name}</span>}
      </div>

      <div className={cn('px-2 pb-2', collapsed && 'hidden')}>
        {me?.impersonation ? (
          // No switching while inside someone else's workspace: leave it first.
          <p className="truncate px-2 py-1.5 text-sm font-medium">{me.currentOrg?.name}</p>
        ) : me ? (
          <OrgSwitcher me={me} />
        ) : null}
      </div>

      <div className="px-2 pb-2">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            onOpenPalette();
          }}
          aria-label="Search or jump to"
          className={cn(
            'flex h-8 w-full items-center gap-2 rounded-md border border-input bg-surface px-2.5 text-sm text-subtle-foreground hover:bg-hover pointer-coarse:h-10',
            collapsed && 'justify-center px-0',
          )}
        >
          <Search className="size-4 shrink-0" aria-hidden />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">Search</span>
              <KeyboardShortcutHint keys={['Ctrl', 'K']} />
            </>
          )}
        </button>
      </div>

      <nav aria-label="Main" className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 py-1">
        {items.map((n) => (
          <Item
            key={n.href}
            href={n.href}
            label={n.label}
            icon={n.icon}
            collapsed={collapsed}
            active={isActivePath(pathname, n.href)}
            onNavigate={onNavigate}
          >
            {n.href === '/wallet' && <WalletBalance />}
          </Item>
        ))}
      </nav>

      <div className="shrink-0 space-y-0.5 border-t px-2 py-2">
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onOpenShortcuts}
                aria-label="Help and shortcuts"
                className="flex h-8 w-full items-center justify-center rounded-md text-muted-foreground hover:bg-hover hover:text-foreground"
              >
                <CircleHelp className="size-4" aria-hidden />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">Help and shortcuts</TooltipContent>
          </Tooltip>
        ) : (
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              onOpenShortcuts();
            }}
            className="flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-sm text-muted-foreground hover:bg-hover hover:text-foreground pointer-coarse:h-10"
          >
            <CircleHelp className="size-4 shrink-0" aria-hidden /> Help
          </button>
        )}
        <Item
          href="/settings"
          label="Settings"
          icon={Settings}
          collapsed={collapsed}
          active={isActivePath(pathname, '/settings')}
          onNavigate={onNavigate}
        />
        {onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn(
              'flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-sm text-subtle-foreground hover:bg-hover hover:text-foreground',
              collapsed && 'justify-center px-0',
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" aria-hidden />
            ) : (
              <>
                <PanelLeftClose className="size-4" aria-hidden /> Collapse
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
