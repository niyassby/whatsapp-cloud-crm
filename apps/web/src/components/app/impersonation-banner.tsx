'use client';

import type { MeResponse } from '@wacrm/shared';
import { Eye } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { leaveImpersonation } from '@/lib/api';
import { endImpersonation } from '@/lib/reseller';
import { Banner } from './banner';

const minutesLeft = (expiresAt: string) =>
  Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 60_000));

/**
 * Always on screen while someone is inside a workspace they do not belong to, so it cannot be
 * mistaken for their own. Closes the view by itself when the time is up. Not dismissible.
 */
export function ImpersonationBanner({
  impersonation,
}: {
  impersonation: NonNullable<MeResponse['impersonation']>;
}) {
  const [left, setLeft] = useState(() => minutesLeft(impersonation.expiresAt));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const tick = () => {
      const now = minutesLeft(impersonation.expiresAt);
      setLeft(now);
      if (now === 0) leaveImpersonation();
    };
    const timer = setInterval(tick, 15_000);
    return () => clearInterval(timer);
  }, [impersonation.expiresAt]);

  return (
    <Banner
      tone="danger"
      icon={Eye}
      testId="impersonation-banner"
      action={
        <Button
          size="sm"
          variant="secondary"
          loading={busy}
          onClick={() => {
            setBusy(true);
            void endImpersonation();
          }}
        >
          Exit workspace
        </Button>
      }
    >
      You are viewing <strong>{impersonation.orgName}</strong> as an outside admin. What you do here
      is recorded for its owners. {left} minute{left === 1 ? '' : 's'} left.
    </Banner>
  );
}
