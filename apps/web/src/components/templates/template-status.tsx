import { REJECTION_EXPLANATIONS } from '@wacrm/shared';
import { StatusBadge } from '@/components/patterns/status-badge';

/** A template's status: the words, color and icon come from lib/status.ts. */
export function TemplateStatusBadge({ status }: { status: string }) {
  return <StatusBadge domain="template" status={status} />;
}

/** Plain language first, with Meta's own code kept for looking it up. */
export function rejectionText(reason: string | null): string {
  if (!reason) return 'Meta did not give a reason.';
  return REJECTION_EXPLANATIONS[reason] ?? `Meta gave the reason ${reason}.`;
}
