import {
  AlertTriangle,
  Ban,
  Check,
  CheckCheck,
  CircleDashed,
  CircleDot,
  Clock,
  FileText,
  Loader2,
  Pause,
  Play,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  X,
  type LucideIcon,
} from 'lucide-react';

/**
 * One place that decides how every status looks: its words, its color and its icon.
 * Status is never carried by color alone, so each state has its own icon and label.
 * Use <StatusBadge domain status /> to show one; add new statuses here, never in a component.
 */
export type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';

export type StatusDomain =
  'campaign' | 'recipient' | 'template' | 'connection' | 'delivery' | 'run' | 'consent' | 'flow';

export interface StatusInfo {
  label: string;
  tone: Tone;
  icon: LucideIcon;
}

const n = (label: string, tone: Tone, icon: LucideIcon): StatusInfo => ({ label, tone, icon });

const STATUSES: Record<StatusDomain, Record<string, StatusInfo>> = {
  campaign: {
    draft: n('Draft', 'neutral', FileText),
    scheduled: n('Scheduled', 'info', Clock),
    preparing: n('Preparing', 'info', Loader2),
    running: n('Sending', 'brand', Play),
    paused: n('Paused', 'warning', Pause),
    completed: n('Completed', 'success', CheckCheck),
    cancelled: n('Cancelled', 'neutral', Ban),
    failed: n('Failed', 'danger', X),
  },
  recipient: {
    pending: n('Waiting', 'neutral', Clock),
    sending: n('Sending', 'info', Loader2),
    sent: n('Sent', 'neutral', Check),
    delivered: n('Delivered', 'neutral', CheckCheck),
    read: n('Read', 'info', CheckCheck),
    replied: n('Replied', 'success', CheckCheck),
    failed: n('Failed', 'danger', X),
    skipped: n('Skipped', 'warning', Ban),
    cancelled: n('Cancelled', 'neutral', Ban),
  },
  template: {
    draft: n('Draft', 'neutral', FileText),
    pending: n('In review', 'info', Clock),
    approved: n('Approved', 'success', Check),
    rejected: n('Rejected', 'danger', X),
    paused: n('Paused', 'warning', Pause),
    disabled: n('Disabled', 'danger', Ban),
    in_appeal: n('In appeal', 'info', Clock),
    pending_deletion: n('Being deleted', 'neutral', Clock),
    deleted: n('Deleted', 'neutral', Ban),
    archived: n('Archived', 'neutral', Ban),
    limit_exceeded: n('Limit reached', 'warning', AlertTriangle),
    locked: n('Locked', 'warning', ShieldAlert),
  },
  connection: {
    connected: n('Connected', 'success', ShieldCheck),
    error: n('Not working', 'danger', ShieldAlert),
    needs_reconnect: n('Reconnect needed', 'warning', ShieldAlert),
    disconnected: n('Disconnected', 'neutral', ShieldOff),
  },
  delivery: {
    queued: n('Queued', 'neutral', Clock),
    sending: n('Sending', 'neutral', Clock),
    sent: n('Sent', 'neutral', Check),
    delivered: n('Delivered', 'neutral', CheckCheck),
    read: n('Read', 'info', CheckCheck),
    failed: n('Failed', 'danger', AlertTriangle),
  },
  run: {
    running: n('Running', 'brand', Play),
    waiting: n('Waiting', 'info', Clock),
    completed: n('Completed', 'success', CheckCheck),
    failed: n('Failed', 'danger', X),
    cancelled: n('Cancelled', 'neutral', Ban),
  },
  consent: {
    opted_in: n('Opted in', 'success', Check),
    opted_out: n('Opted out', 'danger', Ban),
    unknown: n('No consent', 'neutral', CircleDashed),
  },
  flow: {
    draft: n('Draft', 'neutral', FileText),
    on: n('On', 'success', CircleDot),
    off: n('Off', 'neutral', Pause),
  },
};

/** Unknown statuses (Meta adds values) show their own text, neutral, so nothing disappears. */
export function statusInfo(domain: StatusDomain, status: string): StatusInfo {
  // Meta stores statuses in capitals ("APPROVED"), our own code in lowercase: match either.
  return (
    STATUSES[domain][status.toLowerCase()] ??
    n(
      status.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase()),
      'neutral',
      CircleDot,
    )
  );
}

/** Tailwind classes for each tone (token colors only). */
export const TONE_CLASSES: Record<Tone, string> = {
  neutral: 'bg-muted text-foreground',
  brand: 'bg-accent-subtle text-primary',
  success: 'bg-success-subtle text-success',
  warning: 'bg-warning-subtle text-warning',
  danger: 'bg-danger-subtle text-danger',
  info: 'bg-info-subtle text-info',
};
