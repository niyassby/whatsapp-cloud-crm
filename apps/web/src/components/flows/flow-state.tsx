import type { FlowDto } from '@wacrm/shared';
import { StatusBadge } from '@/components/patterns/status-badge';

/** Draft, or on/off with the published version and whether the draft has moved on. */
export function FlowState({ flow }: { flow: FlowDto }) {
  if (!flow.publishedVersion) return <StatusBadge domain="flow" status="draft" />;
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <StatusBadge domain="flow" status={flow.active ? 'on' : 'off'} />
      <span className="tnum text-xs text-muted-foreground">v{flow.publishedVersion}</span>
      {flow.hasUnpublishedChanges && (
        <span className="text-xs text-warning">Unpublished changes</span>
      )}
    </span>
  );
}
