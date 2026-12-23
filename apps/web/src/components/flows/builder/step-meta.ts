import type { FlowNodeType } from '@wacrm/shared';
import {
  CircleStop,
  FileText,
  Globe,
  Headset,
  Hourglass,
  Image,
  LayoutList,
  List,
  MessageCircleQuestion,
  MessageSquare,
  MousePointerClick,
  Plug,
  Sparkles,
  Split,
  Tag,
  Timer,
  UserCheck,
  type LucideIcon,
} from 'lucide-react';

/** One icon per kind of step, used on the canvas, the step list and the menus. */
export const STEP_ICONS: Record<FlowNodeType, LucideIcon> = {
  send_message: MessageSquare,
  send_template: FileText,
  media: Image,
  buttons: MousePointerClick,
  list: List,
  ask_question: MessageCircleQuestion,
  wait_for_reply: Hourglass,
  condition: Split,
  delay: Timer,
  http_request: Globe,
  integration_action: Plug,
  tag: Tag,
  assign_agent: UserCheck,
  ai_reply: Sparkles,
  human_handoff: Headset,
  end: CircleStop,
};

/**
 * Each group of steps has a tint, a stripe color and a name. The name is always shown with the
 * tint, so the group never depends on color alone. All are design tokens.
 */
export const STEP_GROUPS: Record<
  string,
  { name: string; tile: string; stripe: string; minimap: string; icon: LucideIcon }
> = {
  messages: {
    name: 'Message',
    tile: 'bg-accent-subtle text-primary',
    stripe: 'bg-primary',
    minimap: 'var(--primary)',
    icon: MessageSquare,
  },
  questions: {
    name: 'Question',
    tile: 'bg-info-subtle text-info',
    stripe: 'bg-info',
    minimap: 'var(--info)',
    icon: MessageCircleQuestion,
  },
  logic: {
    name: 'Logic',
    tile: 'bg-warning-subtle text-warning',
    stripe: 'bg-warning',
    minimap: 'var(--warning)',
    icon: Split,
  },
  actions: {
    name: 'Action',
    tile: 'bg-success-subtle text-success',
    stripe: 'bg-success',
    minimap: 'var(--success)',
    icon: Plug,
  },
  finish: {
    name: 'Finish',
    tile: 'bg-muted text-muted-foreground',
    stripe: 'bg-border-strong',
    minimap: 'var(--border-strong)',
    icon: CircleStop,
  },
};

export const GROUP_ICON_FALLBACK = LayoutList;
