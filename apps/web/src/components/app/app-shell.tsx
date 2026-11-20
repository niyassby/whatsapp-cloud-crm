'use client';

import { Building2, Menu, Search } from 'lucide-react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useState, type ReactNode } from 'react';
import { CallBar } from '@/components/inbox/call-bar';
import { EmptyState } from '@/components/patterns/states';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { MAIN_NAV, SETTINGS_GROUPS } from '@/lib/navigation';
import { useMe } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { CommandPalette } from './command-palette';
import { ImpersonationBanner } from './impersonation-banner';
import { LowBalanceBanner } from './low-balance-banner';
import { MobileBottomBar } from './mobile-nav';
import { NoOrg } from './no-org';
import { NotificationBell } from './notification-bell';
import { ReconnectBanner } from './reconnect-banner';
import { Breadcrumbs, SectionTabs } from './section-bar';
import { ShortcutsDialog, useGlobalShortcuts } from './shortcuts';
import { Sidebar, useSidebarCollapsed } from './sidebar';
import { TrialBanner } from './trial-banner';
import { UserMenu } from './user-menu';
import { VerifyEmailBanner } from './verify-email-banner';

/**
 * The frame around every workspace page: collapsible sidebar (a drawer and a bottom bar on
 * phones), top bar with breadcrumbs, one banner stack, section tabs, and the page itself.
 * The inbox is a workbench and fills the content area edge to edge.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const inThread = Boolean(useSearchParams().get('c'));
  const me = useMe();
  const [collapsed, toggleCollapsed] = useSidebarCollapsed();
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  // Banners ask the API about the workspace, which a suspended one refuses.
  const usable = Boolean(me.data?.currentOrg) && !me.data?.currentOrg?.suspended;
  const workbench = pathname.startsWith('/inbox');
  // On a phone the thread takes the whole screen, so the bottom bar steps aside.
  const hideBottomBar = workbench && inThread;

  const allowedHrefs = useCallback(
    (href: string) => {
      const perms = me.data?.permissions ?? [];
      const item =
        MAIN_NAV.find((n) => n.href === href) ??
        SETTINGS_GROUPS.flatMap((g) => g.items).find((i) => i.href === href);
      return !item?.permission || perms.includes(item.permission);
    },
    [me.data?.permissions],
  );
  const openPalette = useCallback(() => setPalette(true), []);
  const openShortcuts = useCallback(() => setShortcuts(true), []);
  useGlobalShortcuts({ onPalette: openPalette, onShortcuts: openShortcuts, allowed: allowedHrefs });

  return (
    <div className="flex h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-surface-raised px-3 py-2 text-sm shadow-overlay focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>

      <aside
        className="hidden shrink-0 border-r bg-surface transition-[width] duration-[var(--duration-base)] md:block"
        style={{ width: collapsed ? 'var(--sidebar-width-collapsed)' : 'var(--sidebar-width)' }}
      >
        <Sidebar
          me={me.data}
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
          onOpenPalette={openPalette}
          onOpenShortcuts={openShortcuts}
        />
      </aside>

      <Sheet open={drawer} onOpenChange={setDrawer}>
        <SheetContent side="left" className="w-72 max-w-[85vw] gap-0 p-0 md:hidden">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Pages in this workspace</SheetDescription>
          <Sidebar
            me={me.data}
            onOpenPalette={openPalette}
            onOpenShortcuts={openShortcuts}
            onNavigate={() => setDrawer(false)}
          />
        </SheetContent>
      </Sheet>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-surface px-3 md:px-4">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Open menu"
            onClick={() => setDrawer(true)}
          >
            <Menu aria-hidden />
          </Button>
          <Breadcrumbs />
          <div className="ml-auto flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="Search or jump to"
              onClick={openPalette}
            >
              <Search aria-hidden />
            </Button>
            {usable && <NotificationBell />}
            {me.data ? (
              <UserMenu me={me.data} onShortcuts={openShortcuts} />
            ) : (
              <Skeleton className="size-8 rounded-full" />
            )}
          </div>
        </header>

        {/* One stack for every notice, so they look and behave the same. */}
        {me.data?.impersonation && <ImpersonationBanner impersonation={me.data.impersonation} />}
        {me.data && !me.data.user.emailVerified && !me.data.impersonation && (
          <VerifyEmailBanner email={me.data.user.email} />
        )}
        {usable && <CallBar />}
        {usable && <TrialBanner />}
        {usable && <LowBalanceBanner />}
        {usable && <ReconnectBanner />}

        {usable && <SectionTabs />}

        <main
          id="main"
          tabIndex={-1}
          className={cn(
            'min-h-0 flex-1 outline-none',
            workbench ? 'overflow-hidden p-0' : 'overflow-auto p-4 md:p-6',
            // Room for the phone's bottom bar (56px) so nothing hides under it.
            !hideBottomBar && workbench && 'max-md:pb-[calc(3.5rem+env(safe-area-inset-bottom))]',
            !hideBottomBar && !workbench && 'max-md:pb-[calc(5rem+env(safe-area-inset-bottom))]',
          )}
        >
          {me.isPending ? (
            <Skeleton className="h-40 w-full" />
          ) : me.data && !me.data.currentOrg ? (
            <NoOrg me={me.data} />
          ) : me.data?.currentOrg?.suspended ? (
            <div data-testid="suspended-notice">
              <EmptyState
                icon={Building2}
                title="This workspace is suspended"
                description={`${me.data.currentOrg.name} cannot be used for now. Nothing has been deleted. Contact whoever manages your account to have it restored, or switch to another workspace.`}
              />
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {!hideBottomBar && <MobileBottomBar me={me.data} onMore={() => setDrawer(true)} />}
      <CommandPalette open={palette} onOpenChange={setPalette} />
      <ShortcutsDialog open={shortcuts} onOpenChange={setShortcuts} />
    </div>
  );
}
