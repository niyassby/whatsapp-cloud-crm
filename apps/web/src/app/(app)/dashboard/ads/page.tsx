'use client';

import { PageHeader } from '@/components/patterns/page-header';
import { formatDateValue } from '@/components/patterns/date-picker';
import { TableCard, useTableView } from '@/components/patterns/table-view';
import { useQuery } from '@tanstack/react-query';
import { type AdsReportDto, formatMoney, Permission } from '@wacrm/shared';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { api, ApiError } from '@/lib/api';
import { useCan } from '@/lib/queries';

const RANGES = [7, 30, 90];

/** Click-to-WhatsApp and Instagram ads: what each brought in, and whether the team answered. */
export default function AdsReportPage() {
  const canRead = useCan(Permission.ANALYTICS_READ);
  const [days, setDays] = useState(30);
  const report = useQuery({
    queryKey: ['ads-report', days],
    enabled: canRead,
    retry: false,
    queryFn: () => api<AdsReportDto>(`/analytics/ads?days=${days}`),
  });
  const adRows = report.data?.rows ?? [];
  const view = useTableView(adRows, {
    searchText: (r) => `${r.headline ?? ''} ${r.sourceId ?? ''}`,
  });

  if (!canRead) {
    return <p className="text-sm text-muted-foreground">Only owners and admins can see reports.</p>;
  }
  const notOnPlan =
    report.error instanceof ApiError && report.error.code === 'PLAN_FEATURE_UNAVAILABLE';
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4">
      <PageHeader
        title="Ad attribution"
        description="What each click-to-WhatsApp and Instagram ad brought in, and whether the team answered."
        className="mb-0"
        actions={
          <span className="flex gap-1" role="group" aria-label="Period">
            {RANGES.map((d) => (
              <Button
                key={d}
                size="sm"
                variant={days === d ? 'secondary' : 'ghost'}
                aria-pressed={days === d}
                onClick={() => setDays(d)}
              >
                {d} days
              </Button>
            ))}
          </span>
        }
      />
      <Card>
        <CardHeader>
          <CardTitle>Click-to-chat ads</CardTitle>
          <CardDescription>
            Each message that came from an ad is counted. New people had never written before. Sales
            are paid orders within 7 days of the click.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {notOnPlan ? (
            <p className="text-sm text-muted-foreground">Ad reports are not on your plan.</p>
          ) : report.isPending ? (
            <Skeleton className="h-32 w-full" />
          ) : !report.data?.rows.length ? (
            <p className="text-sm text-muted-foreground">No messages from ads in this period.</p>
          ) : (
            <TableCard view={view} rows={adRows} searchPlaceholder="Search ads" noun="ads">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ad</TableHead>
                    <TableHead className="text-right">Messages</TableHead>
                    <TableHead className="text-right">Conversations</TableHead>
                    <TableHead className="text-right">New people</TableHead>
                    <TableHead className="text-right">Answered</TableHead>
                    <TableHead className="text-right">Sales</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                    <TableHead>Last</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {view.rows.map((r) => (
                    <TableRow key={r.sourceId ?? 'unknown'} data-testid={`ad-${r.sourceId}`}>
                      <TableCell>
                        <div className="font-medium">{r.headline ?? 'Untitled ad'}</div>
                        <div className="text-xs text-muted-foreground">
                          {r.sourceId ?? 'No ad id'}
                        </div>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{r.referrals}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.conversations}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.newContacts}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.replied}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.conversions}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatMoney(r.revenueMicros, report.data.currency)}
                      </TableCell>
                      <TableCell>{formatDateValue(r.lastAt.slice(0, 10))}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableCard>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
