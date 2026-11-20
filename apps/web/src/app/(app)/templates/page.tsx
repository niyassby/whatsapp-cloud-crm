'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Permission, TEMPLATE_STATUSES, type TemplateDto } from '@wacrm/shared';
import { FilePlus2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/patterns/confirm-dialog';
import { type Column, DataTable } from '@/components/patterns/data-table';
import { FilterBar, type FilterChip } from '@/components/patterns/filter-bar';
import { RelativeTime } from '@/components/patterns/money-time';
import { PageHeader } from '@/components/patterns/page-header';
import { EmptyState } from '@/components/patterns/states';
import { rejectionText, TemplateStatusBadge } from '@/components/templates/template-status';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { api } from '@/lib/api';
import { handleApiError } from '@/lib/forms';
import { useCan } from '@/lib/queries';
import { STATUS_LABELS, templateKeys, useTemplates } from '@/lib/templates';

const ALL = '__all__';

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

export default function TemplatesPage() {
  const queryClient = useQueryClient();
  const canManage = useCan(Permission.TEMPLATES_MANAGE);
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<string>();
  const [syncing, setSyncing] = useState(false);
  const [deleting, setDeleting] = useState<TemplateDto | null>(null);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const templates = useTemplates(status, q);
  const items = useMemo(
    () => templates.data?.pages.flatMap((p) => p.items) ?? [],
    [templates.data],
  );
  const refresh = () => queryClient.invalidateQueries({ queryKey: templateKeys.all });
  const filtersActive = Boolean(q || status);
  const clearFilters = () => {
    setSearch('');
    setStatus(undefined);
  };
  const chips: FilterChip[] = [
    q && { id: 'q', label: `Search: ${q}`, onRemove: () => setSearch('') },
    status && {
      id: 'status',
      label: `Status: ${STATUS_LABELS[status] ?? status}`,
      onRemove: () => setStatus(undefined),
    },
  ].filter((c): c is FilterChip => Boolean(c));

  const sync = async () => {
    setSyncing(true);
    try {
      const { changed } = await api<{ changed: number }>('/templates/sync', { method: 'POST' });
      await refresh();
      toast.success(changed ? `${changed} template(s) updated from Meta` : 'Already up to date');
    } catch (err) {
      handleApiError(err);
    } finally {
      setSyncing(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setRemoving(true);
    try {
      await api(`/templates/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      await refresh();
    } catch (err) {
      handleApiError(err);
    } finally {
      setRemoving(false);
    }
  };

  const columns: Column<TemplateDto>[] = [
    {
      id: 'name',
      header: 'Template',
      required: true,
      sortValue: (t) => t.name,
      className: 'min-w-64',
      cell: (t) => (
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <Link href={`/templates/${t.id}`} className="font-medium hover:underline">
              {t.name}
            </Link>
            <span className="text-xs text-muted-foreground">{t.language}</span>
          </div>
          {t.definition && (
            <p
              data-user-text
              dir="auto"
              className="mt-0.5 line-clamp-1 max-w-md text-xs text-muted-foreground"
            >
              {t.definition.body}
            </p>
          )}
          {t.status === 'rejected' && (
            <p className="mt-0.5 text-xs text-danger">{rejectionText(t.rejectedReason)}</p>
          )}
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortValue: (t) => t.status,
      cell: (t) => (
        <div className="flex flex-wrap items-center gap-1">
          <TemplateStatusBadge status={t.status} />
          {!t.supported && <Badge variant="outline">Cannot be sent here</Badge>}
        </div>
      ),
    },
    {
      id: 'category',
      header: 'Category',
      sortValue: (t) => t.category,
      cell: (t) => <Badge variant="secondary">{capitalize(t.category)}</Badge>,
    },
    {
      id: 'quality',
      header: 'Quality',
      cell: (t) =>
        t.qualityScore && t.qualityScore !== 'UNKNOWN' ? (
          <Badge variant={t.qualityScore === 'RED' ? 'danger' : 'outline'}>
            {capitalize(t.qualityScore)}
          </Badge>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      id: 'updated',
      header: 'Updated',
      sortValue: (t) => t.updatedAt,
      cell: (t) => <RelativeTime value={t.updatedAt} className="text-muted-foreground" />,
    },
    ...(canManage
      ? [
          {
            id: 'actions',
            header: 'Actions',
            required: true,
            align: 'right' as const,
            cell: (t: TemplateDto) => (
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Delete ${t.name} (${t.language})`}
                onClick={() => setDeleting(t)}
              >
                Delete
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Templates"
        description="Approved messages you can send outside the 24-hour window. Meta reviews every change."
        actions={
          canManage && (
            <>
              <Button size="sm" variant="secondary" loading={syncing} onClick={() => void sync()}>
                Sync with Meta
              </Button>
              <Button size="sm" asChild>
                <Link href="/templates/new">New template</Link>
              </Button>
            </>
          )
        }
      />

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        searchLabel="Search templates"
        searchPlaceholder="Search by name"
        chips={chips}
        onClear={clearFilters}
        className="mb-3"
      >
        <Select value={status ?? ALL} onValueChange={(v) => setStatus(v === ALL ? undefined : v)}>
          <SelectTrigger aria-label="Filter by status" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any status</SelectItem>
            {TEMPLATE_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {STATUS_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterBar>

      <DataTable
        caption="Message templates"
        columns={columns}
        rows={items}
        rowKey={(t) => t.id}
        loading={templates.isPending}
        error={templates.isError ? templates.error : undefined}
        onRetry={() => void templates.refetch()}
        hasMore={templates.hasNextPage}
        loadingMore={templates.isFetchingNextPage}
        onLoadMore={() => void templates.fetchNextPage()}
        height={640}
        empty={
          filtersActive ? (
            <EmptyState variant="filtered" onClearFilters={clearFilters} compact />
          ) : (
            <EmptyState
              icon={FilePlus2}
              title="No templates yet"
              description="Create one, or sync those you already have at Meta."
              action={
                canManage && (
                  <Button size="sm" asChild>
                    <Link href="/templates/new">New template</Link>
                  </Button>
                )
              }
              compact
            />
          )
        }
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? ''}?`}
        description={
          deleting?.metaTemplateId
            ? 'This also deletes it at Meta, in this language only. After deleting an approved template, Meta does not let you reuse its name for 30 days.'
            : 'This draft was never submitted, so it is only removed here.'
        }
        confirmLabel="Delete template"
        destructive
        loading={removing}
        onConfirm={() => void remove()}
      />
    </div>
  );
}
