'use client';

import {
  FLOW_NODE_META,
  FLOW_TRIGGER_TYPES,
  type FlowNode,
  type FlowTrigger,
  handleLabel,
  nodeHandles,
  nodeSummary,
} from '@wacrm/shared';
import { Handle, type NodeProps, Position } from '@xyflow/react';
import { CircleAlert, Flag, Zap } from 'lucide-react';
import { memo } from 'react';
import { TRIGGER_LABELS } from '@/lib/flows';
import { cn } from '@/lib/utils';
import { STEP_GROUPS, STEP_ICONS } from './step-meta';

export interface StepNodeData extends Record<string, unknown> {
  step: FlowNode;
  isStart: boolean;
  errors: string[];
  /** The simulator went through this step. */
  visited: boolean;
  /** The simulator is waiting here. */
  current: boolean;
}

export interface TriggerNodeData extends Record<string, unknown> {
  trigger: FlowTrigger;
  errors: string[];
}

const targetHandle =
  '!size-3 !rounded-full !border-2 !border-surface !bg-border-strong transition-transform hover:!scale-125';
const sourceHandle =
  '!size-3 !rounded-full !border-2 !border-surface !bg-primary transition-transform hover:!scale-125';

/**
 * A step on the canvas: a stripe and icon for its group, its name and group, what it says, and
 * one labelled exit per outcome along the bottom edge.
 */
export const StepNode = memo(function StepNode({ data, selected }: NodeProps) {
  const { step, isStart, errors, visited, current } = data as StepNodeData;
  const meta = FLOW_NODE_META[step.type];
  const handles = nodeHandles(step);
  const group = STEP_GROUPS[meta.group] ?? STEP_GROUPS.logic!;
  const Icon = STEP_ICONS[step.type] ?? group.icon;
  const summary = nodeSummary(step);
  return (
    <div
      data-testid={`step-${step.id}`}
      className={cn(
        'group/step relative w-72 overflow-hidden rounded-xl border bg-card text-card-foreground transition-[box-shadow,border-color] duration-[var(--duration-fast)]',
        'hover:border-border-strong',
        selected && 'border-primary ring-2 ring-primary/30',
        visited && !current && !selected && 'border-primary/60',
        current && 'ring-2 ring-warning',
        errors.length > 0 && !selected && 'border-danger',
      )}
    >
      <span aria-hidden className={cn('absolute inset-x-0 top-0 h-1', group.stripe)} />
      <Handle type="target" position={Position.Top} className={targetHandle} />
      <div className="flex items-start gap-2.5 px-3 pt-3.5 pb-2">
        <span
          className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', group.tile)}
        >
          <Icon className="size-4" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm leading-5 font-medium">{meta.label}</span>
          <span className="text-[11px] leading-4 text-muted-foreground">{group.name}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {isStart && (
            <span className="inline-flex items-center gap-1 rounded-md bg-accent-subtle px-1.5 py-0.5 text-[11px] font-medium text-primary">
              <Flag className="size-3" aria-hidden /> First
            </span>
          )}
          {errors.length > 0 && (
            <span
              title={errors.join('\n')}
              aria-label={`${errors.length} problems`}
              className="inline-flex items-center gap-0.5 rounded-md bg-danger-subtle px-1 py-0.5 text-[11px] font-medium text-danger"
            >
              <CircleAlert className="size-3" aria-hidden />
              {errors.length}
            </span>
          )}
        </span>
      </div>
      <p
        className={cn(
          'mx-3 mb-3 line-clamp-3 rounded-md bg-muted/60 px-2.5 py-1.5 text-xs leading-relaxed',
          summary ? 'text-foreground/80' : 'text-subtle-foreground italic',
        )}
        dir="auto"
      >
        {summary || 'Not set up yet'}
      </p>
      {handles.length > 0 && (
        <div className="flex border-t bg-surface">
          {handles.map((h, i) => (
            <div
              key={h}
              className={cn('relative flex-1 px-1 pt-1.5 pb-3 text-center', i > 0 && 'border-l')}
            >
              <span className="block truncate text-[11px] font-medium text-muted-foreground">
                {handleLabel(step, h)}
              </span>
              <Handle
                id={h}
                type="source"
                position={Position.Bottom}
                className={sourceHandle}
                style={{ left: '50%' }}
              />
            </div>
          ))}
        </div>
      )}
      <code className="pointer-events-none absolute top-2 right-2 hidden text-[10px] text-subtle-foreground group-hover/step:block">
        {step.id}
      </code>
    </div>
  );
});

/** The trigger, above the first step. Its one exit leads to where the flow starts. */
export const TriggerNode = memo(function TriggerNode({ data, selected }: NodeProps) {
  const { trigger, errors } = data as TriggerNodeData;
  let detail = '';
  if (trigger.type === 'keyword') {
    detail =
      trigger.matchType === 'regex' ? (trigger.pattern ?? '') : trigger.keywords.join(', ') || '—';
  }
  return (
    <div
      data-testid="step-trigger"
      className={cn(
        'w-72 rounded-xl border border-dashed border-warning/60 bg-warning-subtle/50 px-3 py-2.5 transition-[box-shadow,border-color] duration-[var(--duration-fast)] hover:border-warning',
        selected && 'border-solid border-warning ring-2 ring-warning/30',
        errors.length > 0 && 'border-danger',
      )}
    >
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-warning/40 bg-surface text-warning">
          <Zap className="size-4" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            Starts when
          </span>
          <span className="truncate text-sm font-medium" dir="auto">
            {FLOW_TRIGGER_TYPES.includes(trigger.type)
              ? TRIGGER_LABELS[trigger.type]
              : trigger.type}
            {detail ? `: ${detail}` : ''}
          </span>
        </span>
        {errors.length > 0 && (
          <span
            title={errors.join('\n')}
            aria-label={`${errors.length} problems`}
            className="ml-auto"
          >
            <CircleAlert className="size-4 text-danger" aria-hidden />
          </span>
        )}
      </div>
      <Handle id="start" type="source" position={Position.Bottom} className={sourceHandle} />
    </div>
  );
});
