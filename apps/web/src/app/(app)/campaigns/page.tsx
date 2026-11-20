'use client';

import { CAMPAIGN_STATUSES, type CampaignDto, type CampaignStatus } from '@wacrm/shared';
import { Megaphone } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CampaignStatusBadge } from '@/components/campaigns/campaign-status';
import { type Column, DataTable } from '@/components/patterns/data-table';
import { FilterBar, type FilterChip } from '@/components/patterns/filter-bar';
import { RelativeTime } from '@/components/patterns/money-time';
import { PageHeader } from '@/components/patterns/page-header';
import { EmptyState } from '@/components/patterns/states';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CAMPAIGN_STATUS_LABELS, useCampaigns } from '@/lib/campaigns';

const ALL = '__all__';

const columns: Column<CampaignDto>[] = [
  {
    id: 'name',
    header: 'Campaign',
    required: true,
    sortValue: (c) => c.name,
    cell: (c) => (
      <Link href={`/campaigns/${c.id}`} className="font-medium hover:underline">
        {c.name}
      </Link>
    ),
  },
  {
    id: 'status',
    header: 'Status',
    sortValue: (c) => c.status,
    cell: (c) => <CampaignStatusBadge status={c.status} />,
  },
  {
    id: 'template',
    header: 'Template',
    sortValue: (c) => c.templateName,
    cell: (c) => c.templateName,
  },
  {
    id: 'number',
    header: 'Number',
    cell: (c) => <span className="tnum">{c.phoneDisplay ?? '-'}</span>,
  },
  {
    id: 'starts',
    header: 'Starts',
    sortValue: (c) => c.startedAt ?? c.scheduledAt,
    cell: (c) =>
      c.startedAt || c.scheduledAt ? (
        <RelativeTime value={c.startedAt ?? c.scheduledAt} className="text-muted-foreground" />
      ) : (
        <span className="text-muted-foreground">-</span>
      ),
  },
];

export default function CampaignsPage() {
  const [status, setStatus] = useState<CampaignStatus | undefined>();
  const campaigns = useCampaigns(status);
  const rows = useMemo(() => campaigns.data?.pages.flatMap((p) => p.items) ?? [], [campaigns.data]);
  const chips: FilterChip[] = status
    ? [
        {
          id: 'status',
          label: `Status: ${CAMPAIGN_STATUS_LABELS[status]}`,
          onRemove: () => setStatus(undefined),
        },
      ]
    : [];

  return (
    <div className="mx-auto h-full max-w-5xl overflow-y-auto">
      <PageHeader
        title="Campaigns"
        description="Send an approved template to a segment or a list. Consent and cost are checked before anything goes out."
        actions={
          <>
            <Button variant="secondary" asChild>
              <Link href="/campaigns/drips">Drip sequences</Link>
            </Button>
            <Button asChild>
              <Link href="/campaigns/new">New campaign</Link>
            </Button>
          </>
        }
      />

      <FilterBar chips={chips} onClear={() => setStatus(undefined)} className="mb-3">
        <Select
          value={status ?? ALL}
          onValueChange={(v) => setStatus(v === ALL ? undefined : (v as CampaignStatus))}
        >
          <SelectTrigger aria-label="Filter by status" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            {CAMPAIGN_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {CAMPAIGN_STATUS_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterBar>

      <DataTable
        caption="Campaigns"
        columns={columns}
        rows={rows}
        rowKey={(c) => c.id}
        loading={campaigns.isPending}
        error={campaigns.isError ? campaigns.error : undefined}
        onRetry={() => void campaigns.refetch()}
        hasMore={campaigns.hasNextPage}
        loadingMore={campaigns.isFetchingNextPage}
        onLoadMore={() => void campaigns.fetchNextPage()}
        height={640}
        empty={
          status ? (
            <EmptyState variant="filtered" onClearFilters={() => setStatus(undefined)} compact />
          ) : (
            <EmptyState
              icon={Megaphone}
              title="No campaigns yet"
              description="Create your first one: pick a template and who should get it."
              action={
                <Button size="sm" asChild>
                  <Link href="/campaigns/new">New campaign</Link>
                </Button>
              }
              compact
            />
          )
        }
      />
    </div>
  );
}
