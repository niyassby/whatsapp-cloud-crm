'use client';

import '@xyflow/react/dist/style.css';
import { useQueryClient } from '@tanstack/react-query';
import {
  addNode,
  connect,
  duplicateNode,
  FLOW_NODE_GROUPS,
  FLOW_NODE_META,
  FLOW_NODE_TYPES,
  type FlowDefinition,
  flowDefinitionSchema,
  type FlowDto,
  type FlowIssue,
  flowIssues,
  type FlowNode,
  type FlowNodeType,
  handleLabel,
  moveNode,
  newNode,
  nodeHandles,
  Permission,
  removeNode,
  updateNode,
  triggerDataOptions,
  variableOptions,
} from '@wacrm/shared';
import {
  Background,
  BackgroundVariant,
  type Connection,
  Controls,
  type Edge,
  type EdgeChange,
  MarkerType,
  MiniMap,
  type Node,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from '@xyflow/react';
import {
  ArrowDownToLine,
  Copy,
  FlaskConical,
  Flag,
  Maximize,
  MousePointerClick,
  Pencil,
  Plus,
  Search,
  SquarePlus,
  Trash2,
  Unlink,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { type DragEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { api } from '@/lib/api';
import { useContactFields, useTags } from '@/lib/contacts';
import { flowKeys } from '@/lib/flows';
import { useConnections, useConnectors } from '@/lib/integrations';
import { useCan, usePhoneNumbers, useMembers } from '@/lib/queries';
import { useTemplates } from '@/lib/templates';
import { cn } from '@/lib/utils';
import { type BuilderData, StepPanel, TriggerPanel } from './node-form';
import { SimulatorPanel } from './simulator-panel';
import { STEP_GROUPS, STEP_ICONS } from './step-meta';
import { StepNode, type StepNodeData, TriggerNode } from './step-node';

const TRIGGER_ID = '__trigger';
const nodeTypes = { step: StepNode, trigger: TriggerNode };
const DRAG_TYPE = 'application/x-wacrm-step';
/** Rounded orthogonal lines with an arrow and a pill label; colors come from globals.css. */
const EDGE_STYLE = {
  type: 'smoothstep',
  pathOptions: { borderRadius: 14 },
  markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
  labelBgPadding: [6, 3] as [number, number],
  labelBgBorderRadius: 6,
};

export type SaveState = 'saved' | 'saving' | 'unsaved' | { error: string };

function useBuilderData(): BuilderData {
  const templates = useTemplates('approved', '');
  const tags = useTags();
  const members = useMembers();
  const fields = useContactFields();
  const phones = usePhoneNumbers();
  const canIntegrate = useCan(Permission.INTEGRATIONS_MANAGE);
  const connectors = useConnectors(canIntegrate);
  const connections = useConnections(canIntegrate);
  return {
    templates: templates.data?.pages.flatMap((p) => p.items) ?? [],
    tags: tags.data ?? [],
    members: members.data ?? [],
    fields: fields.data ?? [],
    phones: phones.data ?? [],
    connectors: connectors.data ?? [],
    connections: connections.data ?? [],
  };
}

/**
 * Where a new step goes: under the selected step, else under the lowest one, moved right past any
 * step already there, so two steps added under one parent sit side by side instead of stacked.
 */
function placeFor(def: FlowDefinition, selected: string | null) {
  const anchor = def.nodes.find((n) => n.id === selected);
  const lowest = def.nodes.reduce<FlowNode | null>(
    (a, b) => (!a || b.position.y > a.position.y ? b : a),
    null,
  );
  const base = anchor ?? lowest;
  const spot = base ? { x: base.position.x, y: base.position.y + 200 } : { x: 0, y: 140 };
  const taken = (x: number, y: number) =>
    def.nodes.some((n) => Math.abs(n.position.x - x) < 280 && Math.abs(n.position.y - y) < 150);
  while (taken(spot.x, spot.y)) spot.x += 300;
  return spot;
}

/** What was right-clicked, and where on the canvas (flow coordinates). */
type MenuTarget =
  | { kind: 'pane'; at: { x: number; y: number } }
  | { kind: 'trigger'; at: { x: number; y: number } }
  | { kind: 'node'; id: string; at: { x: number; y: number } }
  | { kind: 'edge'; id: string; at: { x: number; y: number } };

/** "Add step" choices as a submenu per group, each step with its icon. */
function StepChoices({ onPick }: { onPick: (type: FlowNodeType) => void }) {
  return (
    <>
      {FLOW_NODE_GROUPS.map((g) => {
        const group = STEP_GROUPS[g.id];
        const GroupIcon = group?.icon ?? Plus;
        return (
          <ContextMenuSub key={g.id}>
            <ContextMenuSubTrigger>
              <GroupIcon aria-hidden /> {g.label}
            </ContextMenuSubTrigger>
            <ContextMenuSubContent className="min-w-56">
              {FLOW_NODE_TYPES.filter((t) => FLOW_NODE_META[t].group === g.id).map((t) => {
                const Icon = STEP_ICONS[t];
                return (
                  <ContextMenuItem key={t} onSelect={() => onPick(t)}>
                    <span
                      className={cn(
                        'flex size-6 items-center justify-center rounded-md',
                        group?.tile,
                      )}
                    >
                      <Icon className="size-3.5 text-current!" aria-hidden />
                    </span>
                    <span className="flex flex-col">
                      <span>{FLOW_NODE_META[t].label}</span>
                      <span className="text-xs text-muted-foreground">
                        {FLOW_NODE_META[t].description}
                      </span>
                    </span>
                  </ContextMenuItem>
                );
              })}
            </ContextMenuSubContent>
          </ContextMenuSub>
        );
      })}
    </>
  );
}

function Canvas({
  def,
  setDef,
  issues,
  selected,
  setSelected,
  path,
  testing,
  onToggleTest,
}: {
  def: FlowDefinition;
  setDef: (fn: (d: FlowDefinition) => FlowDefinition) => void;
  issues: FlowIssue[];
  selected: string | null;
  setSelected: (id: string | null) => void;
  path: { visited: string[]; current: string | null };
  testing: boolean;
  onToggleTest: () => void;
}) {
  const { resolvedTheme } = useTheme();
  const flow = useReactFlow();
  const [target, setTarget] = useState<MenuTarget>({ kind: 'pane', at: { x: 0, y: 0 } });
  const derived = useMemo<Node[]>(() => {
    const start = def.nodes.find((n) => n.id === def.startNodeId);
    const triggerPos = start ? { x: start.position.x, y: start.position.y - 140 } : { x: 0, y: 0 };
    const byNode = new Map<string, string[]>();
    for (const i of issues) {
      if (i.level !== 'error') continue;
      const key = i.nodeId ?? TRIGGER_ID;
      byNode.set(key, [...(byNode.get(key) ?? []), i.message]);
    }
    const visited = new Set(path.visited);
    return [
      {
        id: TRIGGER_ID,
        type: 'trigger',
        position: triggerPos,
        data: { trigger: def.trigger, errors: byNode.get(TRIGGER_ID) ?? [] },
        selected: selected === TRIGGER_ID,
        deletable: false,
        draggable: false,
      },
      ...def.nodes.map((n) => ({
        id: n.id,
        type: 'step',
        position: n.position,
        data: {
          step: n,
          isStart: n.id === def.startNodeId,
          errors: byNode.get(n.id) ?? [],
          visited: visited.has(n.id),
          current: path.current === n.id,
        },
        selected: selected === n.id,
      })),
    ];
  }, [def, issues, selected, path]);

  // A step added or removed: frame the whole flow again, so a new step is never out of view.
  const count = def.nodes.length;
  useEffect(() => {
    const t = requestAnimationFrame(
      () => void flow.fitView({ maxZoom: 1, padding: 0.15, duration: 200 }),
    );
    return () => cancelAnimationFrame(t);
  }, [count, flow]);

  // Local copy so dragging is smooth; positions are written back when a drag ends.
  const [nodes, setNodes] = useState<Node[]>(derived);
  useEffect(() => setNodes(derived), [derived]);

  const edges = useMemo<Edge[]>(() => {
    const list: Edge[] = def.edges.map((e) => {
      const source = def.nodes.find((n) => n.id === e.source);
      return {
        id: e.id,
        source: e.source,
        sourceHandle: e.sourceHandle,
        target: e.target,
        label: source ? handleLabel(source, e.sourceHandle) : e.sourceHandle,
        ...EDGE_STYLE,
        animated: path.visited.includes(e.source) && path.visited.includes(e.target),
      };
    });
    if (def.startNodeId) {
      list.push({
        id: 'trigger-start',
        source: TRIGGER_ID,
        sourceHandle: 'start',
        target: def.startNodeId,
        ...EDGE_STYLE,
        deletable: false,
      });
    }
    return list;
  }, [def, path]);

  const onConnect = useCallback(
    (c: Connection) => {
      if (!c.source || !c.target || c.target === TRIGGER_ID) return;
      if (c.source === TRIGGER_ID) {
        setDef((d) => ({ ...d, startNodeId: c.target }));
        return;
      }
      setDef((d) => connect(d, c.source!, c.sourceHandle ?? 'next', c.target));
    },
    [setDef],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      for (const ch of changes) {
        if (ch.type !== 'remove') continue;
        setDef((d) => {
          const edge = d.edges.find((e) => e.id === ch.id);
          return edge ? connect(d, edge.source, edge.sourceHandle, null) : d;
        });
      }
    },
    [setDef],
  );

  /** A new step at a point, optionally joined after a step's first free exit. */
  const addAt = (type: FlowNodeType, at: { x: number; y: number }, after?: string) =>
    setDef((d) => {
      const n = newNode(d, type, at);
      let next = addNode(d, n);
      const from = after ? d.nodes.find((x) => x.id === after) : undefined;
      if (from) {
        const free = flowHandlesFree(next, from);
        if (free) next = connect(next, from.id, free, n.id);
      }
      setSelected(n.id);
      return next;
    });

  /** Below a step, moved right past anything already there. */
  const below = (id: string) => {
    const n = def.nodes.find((x) => x.id === id);
    const spot = n ? { x: n.position.x, y: n.position.y + 220 } : { x: 0, y: 140 };
    while (
      def.nodes.some(
        (m) => Math.abs(m.position.x - spot.x) < 300 && Math.abs(m.position.y - spot.y) < 160,
      )
    )
      spot.x += 320;
    return spot;
  };

  /** Puts a new step on a connection: the steps from the old target down move to make room. */
  const insertOnEdge = (edgeId: string, type: FlowNodeType) =>
    setDef((d) => {
      const isStart = edgeId === 'trigger-start';
      const edge = d.edges.find((e) => e.id === edgeId);
      const targetId = isStart ? d.startNodeId : edge?.target;
      const targetNode = d.nodes.find((n) => n.id === targetId);
      if (!targetNode || (!isStart && !edge)) return d;
      const at = { ...targetNode.position };
      let next: FlowDefinition = {
        ...d,
        nodes: d.nodes.map((n) =>
          n.position.y >= at.y - 20
            ? { ...n, position: { ...n.position, y: n.position.y + 220 } }
            : n,
        ),
      };
      const n = newNode(next, type, at);
      next = addNode(next, n);
      if (isStart) next = { ...next, startNodeId: n.id };
      else next = connect(next, edge!.source, edge!.sourceHandle, n.id);
      const free = flowHandlesFree(next, n);
      if (free) next = connect(next, n.id, free, targetNode.id);
      setSelected(n.id);
      return next;
    });

  const disconnectExits = (id: string) =>
    setDef((d) => ({ ...d, edges: d.edges.filter((e) => e.source !== id) }));

  const removeEdge = (edgeId: string) =>
    setDef((d) => {
      if (edgeId === 'trigger-start') return { ...d, startNodeId: null };
      const edge = d.edges.find((e) => e.id === edgeId);
      return edge ? connect(d, edge.source, edge.sourceHandle, null) : d;
    });

  const menuNode = target.kind === 'node' ? def.nodes.find((n) => n.id === target.id) : undefined;

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    const type = e.dataTransfer.getData(DRAG_TYPE) as FlowNodeType;
    if (!FLOW_NODE_TYPES.includes(type)) return;
    const position = flow.screenToFlowPosition({ x: e.clientX, y: e.clientY });
    setDef((d) => {
      const node = newNode(d, type, position);
      setSelected(node.id);
      return addNode(d, node);
    });
  };

  const at = (e: { clientX: number; clientY: number }) =>
    flow.screenToFlowPosition({ x: e.clientX, y: e.clientY });

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          className="flow-canvas h-full w-full"
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDrop}
          // Runs before React Flow's own handlers: a right click on empty canvas targets the pane,
          // and a node or edge handler below then narrows it.
          onContextMenuCapture={(e) => setTarget({ kind: 'pane', at: at(e) })}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            colorMode={resolvedTheme === 'dark' ? 'dark' : 'light'}
            onNodesChange={(changes) =>
              setNodes((ns) => {
                for (const ch of changes) {
                  if (ch.type === 'remove' && ch.id !== TRIGGER_ID) {
                    setDef((d) => removeNode(d, ch.id));
                    setSelected(null);
                  }
                }
                return ns.map((n) => {
                  const moved = changes.find((c) => c.type === 'position' && c.id === n.id);
                  return moved && moved.type === 'position' && moved.position
                    ? { ...n, position: moved.position }
                    : n;
                });
              })
            }
            onNodeDragStop={(_, node) => {
              if (node.id !== TRIGGER_ID) setDef((d) => moveNode(d, node.id, node.position));
            }}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(_, node) => setSelected(node.id)}
            onPaneClick={() => setSelected(null)}
            onNodeContextMenu={(e, node) => {
              setSelected(node.id);
              setTarget(
                node.id === TRIGGER_ID
                  ? { kind: 'trigger', at: at(e) }
                  : { kind: 'node', id: node.id, at: at(e) },
              );
            }}
            onEdgeContextMenu={(e, edge) => setTarget({ kind: 'edge', id: edge.id, at: at(e) })}
            snapToGrid
            snapGrid={[10, 10]}
            fitView
            fitViewOptions={{ maxZoom: 1 }}
            minZoom={0.2}
            deleteKeyCode={['Delete', 'Backspace']}
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={18} size={1.4} />
            <Controls showInteractive={false} position="bottom-left" />
            <MiniMap
              pannable
              zoomable
              position="bottom-right"
              className="max-lg:hidden"
              ariaLabel="Overview of the flow"
              nodeBorderRadius={8}
              nodeColor={(n) =>
                n.type === 'trigger'
                  ? 'var(--warning)'
                  : (STEP_GROUPS[FLOW_NODE_META[(n.data as StepNodeData).step.type].group]
                      ?.minimap ?? 'var(--border-strong)')
              }
            />
            <Panel position="top-right">
              <Button
                size="sm"
                variant={testing ? 'default' : 'outline'}
                className={cn(!testing && 'bg-surface')}
                onClick={onToggleTest}
              >
                <FlaskConical className="size-4" aria-hidden /> {testing ? 'Close test' : 'Test'}
              </Button>
            </Panel>
            <Panel position="bottom-center" className="max-md:hidden">
              <p className="rounded-md border bg-surface/90 px-2.5 py-1 text-xs text-muted-foreground backdrop-blur">
                <MousePointerClick className="mr-1 inline size-3.5 align-[-2px]" aria-hidden />
                Right-click the canvas, a step or a line for more options
              </p>
            </Panel>
          </ReactFlow>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-60">
        {target.kind === 'pane' && (
          <>
            <ContextMenuLabel>Canvas</ContextMenuLabel>
            <ContextMenuSub>
              <ContextMenuSubTrigger>
                <SquarePlus aria-hidden /> Add step here
              </ContextMenuSubTrigger>
              <ContextMenuSubContent>
                <StepChoices onPick={(t) => addAt(t, target.at)} />
              </ContextMenuSubContent>
            </ContextMenuSub>
            <ContextMenuItem onSelect={() => setSelected(TRIGGER_ID)}>
              <Zap aria-hidden /> Edit trigger
            </ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuItem
              onSelect={() => void flow.fitView({ maxZoom: 1, padding: 0.15, duration: 200 })}
            >
              <Maximize aria-hidden /> Fit flow to screen
            </ContextMenuItem>
            <ContextMenuItem onSelect={() => void flow.zoomIn({ duration: 150 })}>
              <ZoomIn aria-hidden /> Zoom in
            </ContextMenuItem>
            <ContextMenuItem onSelect={() => void flow.zoomOut({ duration: 150 })}>
              <ZoomOut aria-hidden /> Zoom out
            </ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuItem onSelect={onToggleTest}>
              <FlaskConical aria-hidden /> {testing ? 'Close test' : 'Test this flow'}
            </ContextMenuItem>
          </>
        )}
        {target.kind === 'trigger' && (
          <>
            <ContextMenuLabel>Trigger</ContextMenuLabel>
            <ContextMenuItem onSelect={() => setSelected(TRIGGER_ID)}>
              <Pencil aria-hidden /> Edit trigger
            </ContextMenuItem>
            {!def.startNodeId && (
              <ContextMenuSub>
                <ContextMenuSubTrigger>
                  <SquarePlus aria-hidden /> Add first step
                </ContextMenuSubTrigger>
                <ContextMenuSubContent>
                  <StepChoices onPick={(t) => addAt(t, { x: target.at.x, y: target.at.y + 160 })} />
                </ContextMenuSubContent>
              </ContextMenuSub>
            )}
          </>
        )}
        {target.kind === 'node' && menuNode && (
          <>
            <ContextMenuLabel className="truncate">
              {FLOW_NODE_META[menuNode.type].label} · {menuNode.id}
            </ContextMenuLabel>
            <ContextMenuItem onSelect={() => setSelected(menuNode.id)}>
              <Pencil aria-hidden /> Edit step
            </ContextMenuItem>
            <ContextMenuSub>
              <ContextMenuSubTrigger>
                <ArrowDownToLine aria-hidden /> Add step after
              </ContextMenuSubTrigger>
              <ContextMenuSubContent>
                <StepChoices onPick={(t) => addAt(t, below(menuNode.id), menuNode.id)} />
              </ContextMenuSubContent>
            </ContextMenuSub>
            <ContextMenuItem
              disabled={def.startNodeId === menuNode.id}
              onSelect={() => setDef((d) => ({ ...d, startNodeId: menuNode.id }))}
            >
              <Flag aria-hidden /> Make this the first step
            </ContextMenuItem>
            <ContextMenuItem onSelect={() => setDef((d) => duplicateNode(d, menuNode.id))}>
              <Copy aria-hidden /> Duplicate
            </ContextMenuItem>
            <ContextMenuItem
              disabled={!def.edges.some((e) => e.source === menuNode.id)}
              onSelect={() => disconnectExits(menuNode.id)}
            >
              <Unlink aria-hidden /> Disconnect its exits
            </ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuItem
              variant="destructive"
              onSelect={() => {
                setDef((d) => removeNode(d, menuNode.id));
                setSelected(null);
              }}
            >
              <Trash2 aria-hidden /> Delete step
              <ContextMenuShortcut>Del</ContextMenuShortcut>
            </ContextMenuItem>
          </>
        )}
        {target.kind === 'edge' && (
          <>
            <ContextMenuLabel>Connection</ContextMenuLabel>
            <ContextMenuSub>
              <ContextMenuSubTrigger>
                <SquarePlus aria-hidden /> Insert step here
              </ContextMenuSubTrigger>
              <ContextMenuSubContent>
                <StepChoices onPick={(t) => insertOnEdge(target.id, t)} />
              </ContextMenuSubContent>
            </ContextMenuSub>
            <ContextMenuSeparator />
            <ContextMenuItem variant="destructive" onSelect={() => removeEdge(target.id)}>
              <Unlink aria-hidden /> Remove connection
            </ContextMenuItem>
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}

/** On narrower screens the step list is a menu on the canvas, so the canvas keeps its room. */
function AddStepMenu({ onAdd }: { onAdd: (type: FlowNodeType) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="outline" className="absolute top-2 left-2 z-10 xl:hidden">
          <Plus className="size-4" aria-hidden /> Add step
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-96 overflow-y-auto">
        {FLOW_NODE_GROUPS.map((g) => (
          <div key={g.id}>
            <DropdownMenuLabel>{g.label}</DropdownMenuLabel>
            {FLOW_NODE_TYPES.filter((t) => FLOW_NODE_META[t].group === g.id).map((t) => {
              const Icon = STEP_ICONS[t];
              return (
                <DropdownMenuItem key={t} onSelect={() => onAdd(t)}>
                  <Icon aria-hidden /> {FLOW_NODE_META[t].label}
                </DropdownMenuItem>
              );
            })}
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Palette({ onAdd }: { onAdd: (type: FlowNodeType) => void }) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const matches = (t: FlowNodeType) =>
    !q ||
    FLOW_NODE_META[t].label.toLowerCase().includes(q) ||
    FLOW_NODE_META[t].description.toLowerCase().includes(q);
  return (
    <nav
      aria-label="Add a step"
      className="hidden min-h-0 flex-col overflow-hidden rounded-lg border bg-surface xl:flex"
    >
      <div className="border-b p-2">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-subtle-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a step"
            aria-label="Find a step"
            className="h-8 pl-8"
          />
        </div>
      </div>
      <div className="flex flex-col gap-3 overflow-y-auto p-2">
        {FLOW_NODE_GROUPS.map((g) => {
          const types = FLOW_NODE_TYPES.filter(
            (t) => FLOW_NODE_META[t].group === g.id && matches(t),
          );
          if (types.length === 0) return null;
          const group = STEP_GROUPS[g.id];
          return (
            <div key={g.id} className="flex flex-col gap-0.5">
              <h3 className="px-1.5 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                {g.label}
              </h3>
              {types.map((t) => {
                const Icon = STEP_ICONS[t];
                return (
                  <button
                    key={t}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData(DRAG_TYPE, t);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onClick={() => onAdd(t)}
                    className="group/item flex cursor-grab items-center gap-2.5 rounded-md px-1.5 py-1.5 text-left hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:cursor-grabbing"
                    title={`${FLOW_NODE_META[t].description}. Click to add, or drag onto the canvas.`}
                    aria-label={`Add ${FLOW_NODE_META[t].label}`}
                  >
                    <span
                      className={cn(
                        'flex size-7 shrink-0 items-center justify-center rounded-md',
                        group?.tile,
                      )}
                    >
                      <Icon className="size-3.5" aria-hidden />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm leading-5">{FLOW_NODE_META[t].label}</span>
                      <span className="truncate text-[11px] leading-4 text-muted-foreground">
                        {FLOW_NODE_META[t].description}
                      </span>
                    </span>
                    <Plus
                      className="ml-auto size-3.5 shrink-0 text-subtle-foreground opacity-0 group-hover/item:opacity-100"
                      aria-hidden
                    />
                  </button>
                );
              })}
            </div>
          );
        })}
        {q && FLOW_NODE_TYPES.every((t) => !matches(t)) && (
          <p className="px-1.5 py-4 text-center text-xs text-muted-foreground">No step matches.</p>
        )}
      </div>
    </nav>
  );
}

/**
 * The visual editor. Keeps its own copy of the draft and saves it a moment after each change;
 * the draft may have problems, which show on the steps. Publishing is what checks it fully.
 */
function Builder({
  flow,
  onSaveState,
  registerFlush,
}: {
  flow: FlowDto;
  onSaveState: (s: SaveState) => void;
  registerFlush: (fn: () => Promise<boolean>) => void;
}) {
  const queryClient = useQueryClient();
  const data = useBuilderData();
  const [def, setDefState] = useState<FlowDefinition>(flow.draft);
  const [selected, setSelected] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [path, setPath] = useState<{ visited: string[]; current: string | null }>({
    visited: [],
    current: null,
  });
  const dirty = useRef(false);
  const latest = useRef(def);
  latest.current = def;

  // Replaced from outside (revert, JSON edit, import): take the new draft.
  const lastDraft = useRef(flow.draft);
  useEffect(() => {
    if (flow.draft !== lastDraft.current && !dirty.current) setDefState(flow.draft);
    lastDraft.current = flow.draft;
  }, [flow.draft]);

  const setDef = useCallback((fn: (d: FlowDefinition) => FlowDefinition) => {
    setDefState((d) => {
      const next = fn(d);
      if (next !== d) dirty.current = true;
      return next;
    });
  }, []);

  const save = useCallback(async (): Promise<boolean> => {
    if (!dirty.current) return true;
    const parsed = flowDefinitionSchema.safeParse(latest.current);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      onSaveState({ error: `Not saved: ${first?.path.join('.')} ${first?.message}` });
      return false;
    }
    const sent = latest.current;
    onSaveState('saving');
    try {
      const updated = await api<FlowDto>(`/flows/${flow.id}`, {
        method: 'PUT',
        body: { definition: parsed.data },
      });
      if (latest.current === sent) dirty.current = false;
      lastDraft.current = updated.draft;
      queryClient.setQueryData(flowKeys.one(flow.id), updated);
      onSaveState(dirty.current ? 'unsaved' : 'saved');
      return !dirty.current;
    } catch (err) {
      onSaveState({ error: err instanceof Error ? err.message : 'Could not save' });
      return false;
    }
  }, [flow.id, onSaveState, queryClient]);

  useEffect(() => registerFlush(save), [registerFlush, save]);

  useEffect(() => {
    if (!dirty.current) return;
    onSaveState('unsaved');
    const t = setTimeout(() => void save(), 800);
    return () => clearTimeout(t);
  }, [def, save, onSaveState]);

  const issues = useMemo(() => flowIssues(def), [def]);
  const variables = useMemo(() => {
    const base = variableOptions(
      def,
      data.fields.map((f) => f.key),
    );
    const t = def.trigger;
    if (t.type !== 'integration_event') return base;
    const sample =
      data.connectors.find((c) => c.key === t.connector)?.triggers.find((x) => x.key === t.event)
        ?.sample ?? {};
    return [...base, ...triggerDataOptions(sample)];
  }, [def, data.fields, data.connectors]);
  const node = def.nodes.find((n) => n.id === selected);

  const add = (type: FlowNodeType) =>
    setDef((d) => {
      const n = newNode(d, type, placeFor(d, selected));
      let next = addNode(d, n);
      // Joined to the selected step's first free exit, so building top to bottom needs no wiring.
      const from = d.nodes.find((x) => x.id === selected);
      if (from) {
        const free = flowHandlesFree(next, from);
        if (free) next = connect(next, from.id, free, n.id);
      }
      setSelected(n.id);
      return next;
    });

  return (
    <div className="grid h-full grid-cols-[1fr_20rem] gap-3 xl:grid-cols-[15rem_1fr_22rem]">
      <Palette onAdd={add} />
      <div className="relative min-h-0 overflow-hidden rounded-lg border bg-background">
        <AddStepMenu onAdd={add} />
        <Canvas
          def={def}
          setDef={setDef}
          issues={issues}
          selected={selected}
          setSelected={setSelected}
          path={path}
          testing={testing}
          onToggleTest={() => setTesting((v) => !v)}
        />
      </div>
      <aside className="min-h-0 overflow-y-auto rounded-lg border bg-surface p-4">
        {testing ? (
          <SimulatorPanel def={def} data={data} onPath={setPath} />
        ) : selected === TRIGGER_ID ? (
          <TriggerPanel
            def={def}
            issues={issues}
            data={data}
            onTrigger={(trigger) => setDef((d) => ({ ...d, trigger }))}
            onSettings={(settings) => setDef((d) => ({ ...d, settings }))}
          />
        ) : node ? (
          <StepPanel
            key={node.id}
            node={node}
            def={def}
            issues={issues}
            data={data}
            variables={variables}
            onChange={(n: FlowNode) => setDef((d) => updateNode(d, n))}
            onConnect={(handle, target) => setDef((d) => connect(d, node.id, handle, target))}
            onMakeStart={() => setDef((d) => ({ ...d, startNodeId: node.id }))}
            onDuplicate={() => setDef((d) => duplicateNode(d, node.id))}
            onDelete={() => {
              setDef((d) => removeNode(d, node.id));
              setSelected(null);
            }}
          />
        ) : (
          <div className="flex flex-col gap-4 text-sm">
            <div>
              <h2 className="text-base font-semibold">Build your flow</h2>
              <p className="text-muted-foreground">Select a step to set it up here.</p>
            </div>
            <ol className="flex flex-col gap-3 text-muted-foreground">
              {[
                ['Choose the trigger', 'Click “Starts when” at the top of the canvas.'],
                ['Add steps', 'Click or drag one from the list, or right-click the canvas.'],
                [
                  'Join them',
                  'Drag from an exit to the next step, or pick “Then” in a step’s settings.',
                ],
                ['Test, then publish', 'Run it with Test before turning it on.'],
              ].map(([title, text], i) => (
                <li key={title} className="flex gap-2.5">
                  <span className="tnum flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-xs font-medium text-primary">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block font-medium text-foreground">{title}</span>
                    {text}
                  </span>
                </li>
              ))}
            </ol>
            <p className="text-xs text-muted-foreground">
              Press <kbd className="rounded border bg-muted px-1 font-mono text-[11px]">Delete</kbd>{' '}
              to remove the selected step or connection.
            </p>
            {issues.filter((i) => i.level === 'error').length > 0 && (
              <p className="text-destructive">
                {issues.filter((i) => i.level === 'error').length} problems to fix before
                publishing.
              </p>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}

/** The first exit of a step with nothing connected, or null. */
function flowHandlesFree(def: FlowDefinition, node: FlowNode): string | null {
  const used = new Set(def.edges.filter((e) => e.source === node.id).map((e) => e.sourceHandle));
  const handles = nodeHandles(node);
  return (
    handles.find((h) => !used.has(h) && h !== 'timeout' && h !== 'invalid' && h !== 'failure') ??
    null
  );
}

export function FlowBuilder(props: {
  flow: FlowDto;
  onSaveState: (s: SaveState) => void;
  registerFlush: (fn: () => Promise<boolean>) => void;
}) {
  return (
    <ReactFlowProvider>
      <Builder {...props} />
    </ReactFlowProvider>
  );
}
