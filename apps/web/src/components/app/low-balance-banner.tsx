'use client';

import { formatMoney, Permission } from '@wacrm/shared';
import { AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { useCan } from '@/lib/queries';
import { useWallet } from '@/lib/wallet';
import { Banner } from './banner';

/** Shown to whoever can see the wallet, until the balance recovers. Not dismissible. */
export function LowBalanceBanner() {
  const canRead = useCan(Permission.WALLET_READ);
  const wallet = useWallet(canRead);
  if (!canRead || !wallet.data?.lowBalance) return null;
  const empty = wallet.data.availableMicros <= 0;
  return (
    <Banner
      tone={empty ? 'danger' : 'warning'}
      icon={AlertTriangle}
      action={
        <Link href="/wallet" className="font-medium underline underline-offset-2">
          View wallet
        </Link>
      }
    >
      {empty
        ? 'Your wallet is empty, so paid sends are stopped. Replies to customers still work.'
        : `Your wallet is low: ${formatMoney(wallet.data.balanceMicros, wallet.data.currency)}.`}
    </Banner>
  );
}
