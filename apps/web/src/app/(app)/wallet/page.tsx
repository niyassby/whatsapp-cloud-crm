'use client';

import { DateRangePicker } from '@/components/patterns/date-picker';
import { TableCard, useTableView } from '@/components/patterns/table-view';
import { useQueryClient } from '@tanstack/react-query';
import {
  decimalToMicros,
  formatMoney,
  microsToDecimal,
  Permission,
  RATE_ANY_COUNTRY,
  WALLET_ENTRY_TYPES,
  type WalletDto,
  type WalletEntryType,
} from '@wacrm/shared';
import { useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { TopupDialog } from '@/components/billing/topup-dialog';
import { MetricRow, StatCard } from '@/components/patterns/metrics';
import { PageHeader } from '@/components/patterns/page-header';
import { EmptyState, ErrorState } from '@/components/patterns/states';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { formatDateTime } from '@/lib/format';
import { useTimezone } from '@/lib/use-timezone';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { api, apiDownload } from '@/lib/api';
import { useBillingSummary } from '@/lib/billing';
import { handleApiError } from '@/lib/forms';
import { useCan } from '@/lib/queries';
import {
  ENTRY_LABELS,
  useLedger,
  useRates,
  useWallet,
  useWalletUsage,
  walletKeys,
} from '@/lib/wallet';

const ALL = '__all__';
const DAY = 86_400_000;

const toDateInput = (date: Date) => date.toISOString().slice(0, 10);

function Summary({ wallet }: { wallet: WalletDto }) {
  const money = (micros: number) => formatMoney(micros, wallet.currency);
  return (
    <MetricRow>
      <StatCard label="Balance" value={money(wallet.balanceMicros)} testId="wallet-balance" />
      <StatCard label="Held for campaigns" value={money(wallet.reservedMicros)} />
      <StatCard label="Available to send" value={money(wallet.availableMicros)} />
    </MetricRow>
  );
}

function AlertSettings({ wallet }: { wallet: WalletDto }) {
  const queryClient = useQueryClient();
  const canManage = useCan(Permission.BILLING_MANAGE);
  const saved =
    wallet.lowBalanceThresholdMicros === null
      ? ''
      : microsToDecimal(wallet.lowBalanceThresholdMicros);
  const [value, setValue] = useState(saved);
  const [busy, setBusy] = useState(false);
  const valid = value.trim() === '' || decimalToMicros(value) !== null;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/wallet', {
        method: 'PATCH',
        body: { lowBalanceThreshold: value.trim() || null },
      });
      await queryClient.invalidateQueries({ queryKey: walletKeys.wallet });
      toast.success('Saved');
    } catch (err) {
      handleApiError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Low balance alert</CardTitle>
        <CardDescription>
          Owners get an email once when the balance falls below this, and a banner shows in the app.
          Paid sends stop when there is not enough left for the next one. Replies to customers are
          free and keep working.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => void save(e)} className="flex items-end gap-2">
          <div className="w-48">
            <FormField
              label={`Alert below (${wallet.currency})`}
              name="low-balance"
              value={value}
              disabled={!canManage}
              error={valid ? undefined : 'Enter an amount, like 100 or 49.50'}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Off"
            />
          </div>
          {canManage && (
            <Button type="submit" size="sm" disabled={busy || !valid || value.trim() === saved}>
              Save
            </Button>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

function Usage() {
  const [to] = useState(() => new Date());
  const [days, setDays] = useState('30');
  const from = useMemo(() => new Date(to.getTime() - Number(days) * DAY).toISOString(), [to, days]);
  const usage = useWalletUsage(from, to.toISOString());
  const data = usage.data;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div className="grid gap-1.5">
          <CardTitle>Usage by category</CardTitle>
          <CardDescription>After refunds.</CardDescription>
        </div>
        <Select value={days} onValueChange={setDays}>
          <SelectTrigger aria-label="Usage period" size="sm" className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        {usage.isPending ? (
          <Skeleton className="h-20 w-full" />
        ) : !data?.rows.length ? (
          <p className="text-sm text-muted-foreground">No charges in this period.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Messages</TableHead>
                <TableHead className="text-right">Cost</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.rows.map((r) => (
                <TableRow key={r.category}>
                  <TableCell className={AI_RATE_LABELS[r.category] ? undefined : 'capitalize'}>
                    {AI_RATE_LABELS[r.category] ?? r.category}
                  </TableCell>
                  <TableCell className="text-right">{r.messages.toLocaleString()}</TableCell>
                  <TableCell className="text-right">
                    {formatMoney(r.costMicros, data.currency)}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell className="font-medium">Total</TableCell>
                <TableCell />
                <TableCell className="text-right font-medium">
                  {formatMoney(data.totalMicros, data.currency)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

/** AI usage is priced per million tokens, not per message. */
const AI_RATE_LABELS: Record<string, string> = {
  ai_input: 'AI, text read (per million tokens)',
  ai_output: 'AI, text written (per million tokens)',
  ai_embedding: 'AI, knowledge base (per million tokens)',
};

function Rates({ currency }: { currency: string }) {
  const rates = useRates();
  const rateRows = rates.data ?? [];
  const view = useTableView(rateRows, {
    searchText: (r) => (r.country === RATE_ANY_COUNTRY ? 'Other countries' : r.country),
    filters: [{ id: 'category', label: 'Category', value: (r) => r.category }],
    pageSize: 10,
  });
  if (!rateRows.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Current prices</CardTitle>
        <CardDescription>
          Per message unless shown otherwise. Utility templates inside a 24-hour window and replies
          to customers are free.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <TableCard view={view} rows={rateRows} searchPlaceholder="Search countries" noun="prices">
          <Table aria-label="Prices by country and category">
            <TableHeader>
              <TableRow>
                <TableHead>Country</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Price</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {view.rows.map((r) => (
                <TableRow key={`${r.country}:${r.category}`}>
                  <TableCell>
                    {r.country === RATE_ANY_COUNTRY ? 'Other countries' : r.country}
                  </TableCell>
                  <TableCell className="capitalize">{r.category}</TableCell>
                  <TableCell className="text-right">
                    {formatMoney(r.rateMicros, currency)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      </CardContent>
    </Card>
  );
}

function Ledger({ currency }: { currency: string }) {
  const tz = useTimezone();
  const [type, setType] = useState<WalletEntryType>();
  const ledger = useLedger(type);
  const items = ledger.data?.pages.flatMap((p) => p.items) ?? [];
  const view = useTableView(items, {
    searchText: (e) =>
      [ENTRY_LABELS[e.type], e.rate?.category, e.rate?.country, e.description]
        .filter(Boolean)
        .join(' '),
  });
  const [from, setFrom] = useState(() => toDateInput(new Date(Date.now() - 30 * DAY)));
  const [to, setTo] = useState(() => toDateInput(new Date()));
  const [exporting, setExporting] = useState(false);

  const download = async () => {
    setExporting(true);
    try {
      const params = new URLSearchParams({
        from: new Date(`${from}T00:00:00Z`).toISOString(),
        to: new Date(`${to}T23:59:59Z`).toISOString(),
      });
      await apiDownload(`/wallet/ledger/export?${params}`, `wallet-ledger-${from}-to-${to}.csv`);
    } catch (err) {
      handleApiError(err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ledger</CardTitle>
        <CardDescription>
          Every movement of money. Entries are never changed: a correction is a new entry.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <div className="flex flex-wrap items-end gap-2">
          <Select
            value={type ?? ALL}
            onValueChange={(v) => setType(v === ALL ? undefined : (v as WalletEntryType))}
          >
            <SelectTrigger aria-label="Filter by type" className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All entries</SelectItem>
              {WALLET_ENTRY_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {ENTRY_LABELS[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="ml-auto flex flex-wrap items-end gap-2">
            <DateRangePicker
              from={from}
              to={to}
              aria-label="Dates to export"
              className="w-60"
              onChange={(r) => {
                setFrom(r.from);
                setTo(r.to);
              }}
            />
            <Button
              size="sm"
              variant="outline"
              disabled={exporting || !from || !to}
              onClick={() => void download()}
            >
              {exporting ? 'Exporting…' : 'Export CSV'}
            </Button>
          </div>
        </div>
        {ledger.isPending ? (
          <Skeleton className="h-32 w-full" />
        ) : items.length === 0 ? (
          <EmptyState
            title="No entries yet"
            description="Top-ups, charges and refunds show up here."
            compact
          />
        ) : (
          <TableCard
            view={view}
            rows={items}
            searchPlaceholder="Search entries"
            noun="entries"
            hasMore={ledger.hasNextPage}
            onLoadMore={() => void ledger.fetchNextPage()}
            loadingMore={ledger.isFetchingNextPage}
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {view.rows.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(e.createdAt, tz)}
                    </TableCell>
                    <TableCell>{ENTRY_LABELS[e.type]}</TableCell>
                    <TableCell className="max-w-64 truncate text-muted-foreground">
                      {[
                        e.rate?.category,
                        e.rate?.country && e.rate.country !== RATE_ANY_COUNTRY
                          ? e.rate.country
                          : null,
                        e.description,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </TableCell>
                    <TableCell
                      className={`tnum text-right ${e.amountMicros > 0 ? 'text-success' : ''}`}
                    >
                      {e.amountMicros > 0 ? '+' : ''}
                      {formatMoney(e.amountMicros, currency)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatMoney(e.balanceAfterMicros, currency)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableCard>
        )}
      </CardContent>
    </Card>
  );
}

/** Shown after coming back from the provider. The balance itself only moves by webhook. */
function PaymentNotice() {
  const payment = useSearchParams().get('payment');
  if (payment === 'done') {
    return (
      <Alert variant="info">
        <AlertDescription>
          Thanks, your payment is being confirmed. The balance updates by itself.
        </AlertDescription>
      </Alert>
    );
  }
  if (payment === 'cancelled') {
    return (
      <Alert>
        <AlertDescription>Payment cancelled. Nothing was charged.</AlertDescription>
      </Alert>
    );
  }
  return null;
}

export default function WalletPage() {
  const canRead = useCan(Permission.WALLET_READ);
  const canPay = useCan(Permission.BILLING_MANAGE);
  const wallet = useWallet(canRead);
  // A partner adds funds for a workspace it manages, so the button is not offered there.
  const billing = useBillingSummary(canPay);
  const [addingFunds, setAddingFunds] = useState(false);

  if (!canRead) {
    return (
      <EmptyState
        variant="no-permission"
        title="The wallet is for owners and admins"
        description="Only owners and admins can see the wallet."
      />
    );
  }
  return (
    <div className="mx-auto grid max-w-5xl gap-4">
      <PageHeader
        title="Wallet"
        description="Prepaid balance for messages and AI. Replies to customers are free and always work."
        className="mb-0"
        actions={
          canPay &&
          wallet.data &&
          billing.data &&
          !billing.data.managedBy && <Button onClick={() => setAddingFunds(true)}>Add funds</Button>
        }
      />
      <Suspense>
        <PaymentNotice />
      </Suspense>
      {wallet.data && addingFunds && (
        <TopupDialog open onClose={() => setAddingFunds(false)} currency={wallet.data.currency} />
      )}
      {wallet.isPending ? (
        <Skeleton className="h-24 w-full" />
      ) : wallet.isError || !wallet.data ? (
        <ErrorState
          error={wallet.error}
          title="Could not load the wallet"
          onRetry={() => void wallet.refetch()}
        />
      ) : (
        <>
          <Summary wallet={wallet.data} />
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Usage />
            <div className="grid gap-4">
              <AlertSettings
                key={wallet.data.lowBalanceThresholdMicros ?? 'off'}
                wallet={wallet.data}
              />
              <Rates currency={wallet.data.currency} />
            </div>
          </div>
          <Ledger currency={wallet.data.currency} />
        </>
      )}
    </div>
  );
}
