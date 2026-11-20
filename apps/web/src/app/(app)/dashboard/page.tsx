'use client';

import { useState } from 'react';
import { VolumeChart } from '@/components/dashboard/volume-chart';
import { MetricRow, StatCard } from '@/components/patterns/metrics';
import { PageHeader } from '@/components/patterns/page-header';
import { EmptyState, ErrorState } from '@/components/patterns/states';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useDashboard } from '@/lib/campaigns';
import { formatDuration, formatNumber, formatPercent } from '@/lib/format';

const percent = (rate: number | null) => (rate === null ? '-' : formatPercent(rate, 1));

export default function DashboardPage() {
  const [days, setDays] = useState(30);
  const dashboard = useDashboard(days);
  const data = dashboard.data;
  const hasMessages = data ? data.totals.inbound + data.totals.outbound > 0 : false;

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl">
        <PageHeader
          title="Dashboard"
          description={data ? `Days are counted in ${data.timezone}.` : undefined}
          actions={
            <Select value={String(days)} onValueChange={(v) => setDays(Number(v))}>
              <SelectTrigger aria-label="Time range" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
          }
        />

        {dashboard.isError ? (
          <ErrorState error={dashboard.error} onRetry={() => void dashboard.refetch()} />
        ) : !data ? (
          <div className="grid gap-4">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-80 w-full" />
          </div>
        ) : (
          <div className="grid gap-4">
            <MetricRow>
              <StatCard
                label="Delivery rate"
                value={percent(data.outbound.deliveryRate)}
                testId="tile-Delivery rate"
                hint={`${formatNumber(data.outbound.delivered)} of ${formatNumber(data.outbound.attempted)} sent`}
              />
              <StatCard
                label="Read rate"
                value={percent(data.outbound.readRate)}
                testId="tile-Read rate"
                hint={`${formatNumber(data.outbound.read)} read, ${formatNumber(data.outbound.failed)} failed`}
              />
              <StatCard
                label="Median response time"
                value={
                  data.responseTime.medianSeconds === null
                    ? '-'
                    : formatDuration(data.responseTime.medianSeconds)
                }
                testId="tile-Median response time"
                hint={`Across ${formatNumber(data.responseTime.replied)} team replies`}
              />
              <StatCard
                label="Active conversations"
                value={formatNumber(data.activeConversations)}
                testId="tile-Active conversations"
                hint="Open right now"
              />
            </MetricRow>

            <Card>
              <CardHeader>
                <CardTitle>Messages per day</CardTitle>
                <CardDescription>
                  {formatNumber(data.totals.inbound)} received, {formatNumber(data.totals.outbound)}{' '}
                  sent
                </CardDescription>
              </CardHeader>
              <CardContent>
                {hasMessages ? (
                  <VolumeChart points={data.volume} />
                ) : (
                  <EmptyState
                    title="No messages in this period yet"
                    description="Messages you send and receive show up here, day by day."
                    compact
                  />
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
