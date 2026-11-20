import { Permission } from '@wacrm/shared';
import {
  ChartLine,
  FileText,
  Inbox,
  Megaphone,
  Plug,
  Users,
  Wallet,
  Workflow,
  type LucideIcon,
} from 'lucide-react';

/**
 * Every page the app can show, in one place: the sidebar, mobile bar, command palette,
 * breadcrumbs, section tabs and settings menu are all built from this. A person only sees what
 * their permissions allow (the API still decides). URLs never change here.
 */
export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  permission?: Permission;
}

export const MAIN_NAV: NavItem[] = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    icon: ChartLine,
    permission: Permission.ANALYTICS_READ,
  },
  { href: '/inbox', label: 'Inbox', icon: Inbox },
  { href: '/contacts', label: 'Contacts', icon: Users },
  {
    href: '/campaigns',
    label: 'Campaigns',
    icon: Megaphone,
    permission: Permission.CAMPAIGNS_MANAGE,
  },
  { href: '/templates', label: 'Templates', icon: FileText },
  { href: '/flows', label: 'Flows', icon: Workflow, permission: Permission.FLOWS_MANAGE },
  {
    href: '/integrations',
    label: 'Integrations',
    icon: Plug,
    permission: Permission.INTEGRATIONS_MANAGE,
  },
  { href: '/wallet', label: 'Wallet', icon: Wallet, permission: Permission.WALLET_READ },
];

/** The five sections used most on a phone; the rest sit behind "More". */
export const MOBILE_NAV = ['/inbox', '/contacts', '/campaigns', '/dashboard'];

export interface SettingsItem {
  href: string;
  label: string;
  permission?: Permission;
}
export interface SettingsGroup {
  title: string;
  items: SettingsItem[];
}

export const SETTINGS_GROUPS: SettingsGroup[] = [
  {
    title: 'Workspace',
    items: [
      { href: '/settings/general', label: 'General', permission: Permission.ORG_READ },
      { href: '/settings/team', label: 'Team', permission: Permission.TEAM_READ },
      { href: '/settings/security', label: 'Security' },
      { href: '/settings/audit', label: 'Audit log', permission: Permission.AUDIT_READ },
      { href: '/settings/privacy', label: 'Privacy', permission: Permission.ORG_DELETE },
    ],
  },
  {
    title: 'WhatsApp',
    items: [
      { href: '/settings/whatsapp', label: 'Numbers', permission: Permission.WHATSAPP_MANAGE },
      { href: '/settings/channels', label: 'Channels', permission: Permission.CHANNELS_MANAGE },
      { href: '/settings/inbox', label: 'Inbox', permission: Permission.INBOX_ASSIGN },
      { href: '/settings/contacts', label: 'Contacts', permission: Permission.CONTACTS_MANAGE },
      {
        href: '/settings/automation',
        label: 'Automation',
        permission: Permission.AUTOMATION_MANAGE,
      },
      { href: '/settings/ai', label: 'AI assistant', permission: Permission.AI_MANAGE },
      {
        href: '/settings/whatsapp-tools',
        label: 'WhatsApp tools',
        permission: Permission.CHANNELS_MANAGE,
      },
    ],
  },
  {
    title: 'Developers',
    items: [
      { href: '/settings/api-keys', label: 'API keys', permission: Permission.API_KEYS_MANAGE },
      { href: '/settings/webhooks', label: 'Webhooks', permission: Permission.API_KEYS_MANAGE },
    ],
  },
  {
    title: 'Billing',
    items: [
      { href: '/settings/billing', label: 'Plan and billing', permission: Permission.BILLING_READ },
    ],
  },
];

export interface SectionTab {
  href: string;
  label: string;
  permission?: Permission;
}

/** Pages that belong together get tabs under the top bar instead of extra sidebar rows. */
export const SECTION_TABS: { match: (path: string) => boolean; tabs: SectionTab[] }[] = [
  {
    match: (p) => p === '/dashboard' || p === '/dashboard/ads' || p === '/reports',
    tabs: [
      { href: '/dashboard', label: 'Overview' },
      { href: '/reports', label: 'Reports' },
      { href: '/dashboard/ads', label: 'Ad attribution' },
    ],
  },
  {
    match: (p) => p === '/contacts' || p === '/contacts/segments',
    tabs: [
      { href: '/contacts', label: 'All contacts' },
      { href: '/contacts/segments', label: 'Segments' },
    ],
  },
  {
    match: (p) => p === '/campaigns' || p === '/campaigns/drips',
    tabs: [
      { href: '/campaigns', label: 'Broadcasts' },
      { href: '/campaigns/drips', label: 'Drip sequences' },
    ],
  },
];

const STATIC_CRUMBS: Record<string, string[]> = {
  '/dashboard': ['Dashboard'],
  '/dashboard/ads': ['Dashboard', 'Ad attribution'],
  '/reports': ['Dashboard', 'Reports'],
  '/inbox': ['Inbox'],
  '/contacts': ['Contacts'],
  '/contacts/segments': ['Contacts', 'Segments'],
  '/templates': ['Templates'],
  '/templates/new': ['Templates', 'New template'],
  '/campaigns': ['Campaigns'],
  '/campaigns/new': ['Campaigns', 'New campaign'],
  '/campaigns/drips': ['Campaigns', 'Drip sequences'],
  '/flows': ['Flows'],
  '/integrations': ['Integrations'],
  '/wallet': ['Wallet'],
  '/settings': ['Settings'],
  '/partner': ['Partner console'],
  '/admin': ['Platform admin'],
};

const DETAIL_CRUMBS: [string, string, string][] = [
  ['/contacts/', 'Contacts', 'Contact'],
  ['/templates/', 'Templates', 'Template'],
  ['/campaigns/', 'Campaigns', 'Campaign'],
  ['/flows/', 'Flows', 'Flow'],
  ['/integrations/', 'Integrations', 'Connection'],
];

/** Breadcrumb labels for a path. Parents link back; the last one is the current page. */
export function breadcrumbsFor(pathname: string): { label: string; href?: string }[] {
  const path = pathname.replace(/\/$/, '') || '/';
  const parentHref: Record<string, string> = {
    Dashboard: '/dashboard',
    Contacts: '/contacts',
    Templates: '/templates',
    Campaigns: '/campaigns',
    Flows: '/flows',
    Integrations: '/integrations',
    Settings: '/settings',
  };
  const labels =
    STATIC_CRUMBS[path] ??
    (() => {
      for (const [prefix, parent, leaf] of DETAIL_CRUMBS) {
        if (path.startsWith(prefix)) return [parent, leaf];
      }
      if (path.startsWith('/settings/')) {
        for (const g of SETTINGS_GROUPS) {
          const item = g.items.find((i) => i.href === path);
          if (item) return ['Settings', item.label];
        }
        return ['Settings'];
      }
      return [];
    })();
  return labels.map((label, i) =>
    i < labels.length - 1 ? { label, href: parentHref[label] } : { label },
  );
}

export const isActivePath = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);
