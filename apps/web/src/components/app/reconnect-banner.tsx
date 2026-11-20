'use client';

import { Permission } from '@wacrm/shared';
import { PlugZap } from 'lucide-react';
import Link from 'next/link';
import { useConnections } from '@/lib/integrations';
import { useCan } from '@/lib/queries';
import { Banner } from './banner';

/** Shown to whoever manages integrations while a connection needs signing in again. */
export function ReconnectBanner() {
  const canManage = useCan(Permission.INTEGRATIONS_MANAGE);
  const connections = useConnections(canManage);
  const broken = (connections.data ?? []).filter((c) => c.status === 'needs_reconnect');
  if (!canManage || broken.length === 0) return null;
  const first = broken[0]!;
  return (
    <Banner
      icon={PlugZap}
      action={
        <Link
          href={broken.length === 1 ? `/integrations/${first.id}` : '/integrations'}
          className="font-medium underline underline-offset-2"
        >
          Reconnect
        </Link>
      }
    >
      {broken.length === 1
        ? `${first.name} needs to be reconnected, so its events and actions are paused.`
        : `${broken.length} integrations need to be reconnected.`}
    </Banner>
  );
}
