'use client';

import { Permission } from '@wacrm/shared';
import { Clock } from 'lucide-react';
import Link from 'next/link';
import { daysUntil, useBillingSummary } from '@/lib/billing';
import { useCan } from '@/lib/queries';
import { Banner } from './banner';

const SOON_DAYS = 7;

/** For whoever can act on it: a trial ending soon, an ended plan, or a payment that failed. */
export function TrialBanner() {
  const canRead = useCan(Permission.BILLING_READ);
  const { data } = useBillingSummary(canRead);
  if (!canRead || !data) return null;

  let text: string | null = null;
  let kind = '';
  if (data.status === 'expired') {
    text = 'Your plan has ended, so limits have dropped to the Free plan.';
    kind = 'expired';
  } else if (data.status === 'past_due') {
    text = 'Your last payment failed. Update your payment method to keep your plan.';
    kind = 'past_due';
  } else if (data.status === 'trialing' && data.trialEndsAt) {
    const days = daysUntil(data.trialEndsAt);
    if (days <= SOON_DAYS) {
      text = `Your trial ends in ${days} day${days === 1 ? '' : 's'}.`;
      kind = 'trial';
    }
  }
  if (!text) return null;

  return (
    <Banner
      tone={kind === 'trial' ? 'info' : 'warning'}
      icon={Clock}
      // A trial reminder can wait; a failed payment or ended plan comes back every visit.
      dismissKey={kind === 'trial' ? 'trial' : undefined}
      action={
        <Link href="/settings/billing" className="font-medium underline underline-offset-2">
          View billing
        </Link>
      }
    >
      {text}
    </Banner>
  );
}
