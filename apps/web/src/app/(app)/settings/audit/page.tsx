'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DateRangePicker } from '@/components/patterns/date-picker';
import { TableCard, useTableView } from '@/components/patterns/table-view';
import { AUDIT_GROUPS, auditDetail, auditLabel } from '@wacrm/shared';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { apiDownload } from '@/lib/api';
import { useAuditLogs, useMembers } from '@/lib/queries';

const ANY = '__any';

export default function AuditLogPage() {
  const [action, setAction] = useState('');
  const [actorUserId, setActorUserId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const filters = { action, actorUserId, from, to };
  const logs = useAuditLogs(filters);
  const members = useMembers();
  const items = logs.data?.pages.flatMap((p) => p.items) ?? [];
  const view = useTableView(items, {
    searchText: (l) =>
      `${l.actorName ?? ''} ${auditLabel(l.action)} ${auditDetail(l.metadata)} ${l.ip ?? ''}`,
  });
  const [exporting, setExporting] = useState(false);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const params = new URLSearchParams(
        Object.entries(filters).filter((e): e is [string, string] => Boolean(e[1])),
      );
      await apiDownload(`/orgs/current/audit-logs/export?${params}`, 'audit-log.csv');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not export');
    } finally {
      setExporting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Audit log</CardTitle>
        <CardDescription>
          Sensitive actions in this workspace, newest first. Dates are in UTC.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <Label htmlFor="audit-action">Kind</Label>
            <Select value={action || ANY} onValueChange={(v) => setAction(v === ANY ? '' : v)}>
              <SelectTrigger id="audit-action" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>Everything</SelectItem>
                {Object.entries(AUDIT_GROUPS).map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="audit-person">Person</Label>
            <Select
              value={actorUserId || ANY}
              onValueChange={(v) => setActorUserId(v === ANY ? '' : v)}
            >
              <SelectTrigger id="audit-person" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>Anyone</SelectItem>
                {(members.data ?? []).map((m) => (
                  <SelectItem key={m.userId} value={m.userId}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="audit-dates">Dates (UTC)</Label>
            <DateRangePicker
              id="audit-dates"
              from={from}
              to={to}
              placeholder="Any date"
              clearable
              onChange={(r) => {
                setFrom(r.from);
                setTo(r.to);
              }}
            />
          </div>
          <Button
            variant="outline"
            className="ml-auto"
            disabled={exporting}
            onClick={() => void exportCsv()}
          >
            <Download className="size-4" /> Export CSV
          </Button>
        </div>

        {logs.isPending ? (
          <Skeleton className="h-40 w-full" />
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing matches these filters.</p>
        ) : (
          <TableCard
            view={view}
            rows={items}
            searchPlaceholder="Search loaded entries"
            noun="entries"
            hasMore={logs.hasNextPage}
            onLoadMore={() => void logs.fetchNextPage()}
            loadingMore={logs.isFetchingNextPage}
          >
            <Table data-testid="audit-table">
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Who</TableHead>
                  <TableHead>What</TableHead>
                  <TableHead>IP</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {view.rows.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {new Date(log.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      {log.actorName ?? (log.impersonated ? 'Outside admin' : 'System')}{' '}
                      {log.impersonated && (
                        <Badge
                          variant="outline"
                          title="Done by your partner or the platform, not a member"
                        >
                          Not a member
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div>{auditLabel(log.action)}</div>
                      <div className="text-xs text-muted-foreground">
                        {auditDetail(log.metadata)}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{log.ip ?? ''}</TableCell>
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
