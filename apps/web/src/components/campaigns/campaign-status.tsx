import type { CampaignStatus } from '@wacrm/shared';
import { StatusBadge } from '@/components/patterns/status-badge';

export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  return <StatusBadge domain="campaign" status={status} />;
}
