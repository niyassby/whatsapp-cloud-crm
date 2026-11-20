import type { OptInStatus } from '@wacrm/shared';
import { StatusBadge } from '@/components/patterns/status-badge';

/** Consent is always visible and never ambiguous: words, icon and color together. */
export function ConsentBadge({ status }: { status: OptInStatus }) {
  return <StatusBadge domain="consent" status={status} />;
}
