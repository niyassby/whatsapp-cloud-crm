'use client';

import { Check, CheckCheck, Clock, Download, Lock, Plus, Trash2 } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useState, type ReactNode } from 'react';
import { ConfirmDialog } from '@/components/patterns/confirm-dialog';
import { DataTable, type Column } from '@/components/patterns/data-table';
import { FilterBar, SavedViewMenu } from '@/components/patterns/filter-bar';
import { FormSection, Section } from '@/components/patterns/forms';
import { MetricRow, StatCard, UsageMeter } from '@/components/patterns/metrics';
import { Money } from '@/components/patterns/money-time';
import { PageHeader } from '@/components/patterns/page-header';
import { CopyField, SecretReveal } from '@/components/patterns/secrets';
import { StatusBadge } from '@/components/patterns/status-badge';
import { Stepper, KeyboardShortcutHint } from '@/components/patterns/stepper';
import { EmptyState, ErrorState, PlanGate } from '@/components/patterns/states';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@/components/ui/command';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { BRAND } from '@/lib/brand';
import { CONTRAST_PAIRS, contrastRatio } from '@/lib/design-tokens';
import { formatDate, formatDateTime, formatDuration, relativeTime } from '@/lib/format';
import type { StatusDomain } from '@/lib/status';

const TOKENS = [
  'background',
  'surface',
  'surface-raised',
  'border',
  'border-strong',
  'foreground',
  'muted-foreground',
  'subtle-foreground',
  'primary',
  'primary-hover',
  'on-primary',
  'accent-subtle',
  'success',
  'success-subtle',
  'warning',
  'warning-subtle',
  'danger',
  'danger-subtle',
  'info',
  'info-subtle',
  'bubble-in',
  'bubble-out',
  'bubble-note',
];

const STATUS_SAMPLES: Record<StatusDomain, string[]> = {
  campaign: [
    'draft',
    'scheduled',
    'preparing',
    'running',
    'paused',
    'completed',
    'cancelled',
    'failed',
  ],
  recipient: ['pending', 'sent', 'delivered', 'read', 'replied', 'failed', 'skipped'],
  template: ['draft', 'pending', 'approved', 'rejected', 'paused', 'disabled'],
  connection: ['connected', 'needs_reconnect', 'error', 'disconnected'],
  delivery: ['queued', 'sent', 'delivered', 'read', 'failed'],
  run: ['running', 'waiting', 'completed', 'failed', 'cancelled'],
  consent: ['opted_in', 'opted_out', 'unknown'],
  flow: ['draft', 'on', 'off'],
};

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Section title={title} id={title.toLowerCase().replace(/[^a-z]+/g, '-')}>
      {children}
    </Section>
  );
}

function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return (
    <div role="group" aria-label="Theme" className="flex gap-1">
      {(['light', 'dark', 'system'] as const).map((t) => (
        <Button
          key={t}
          size="sm"
          variant={theme === t ? 'default' : 'secondary'}
          aria-pressed={theme === t}
          onClick={() => setTheme(t)}
        >
          {t[0]?.toUpperCase() + t.slice(1)}
        </Button>
      ))}
    </div>
  );
}

function ContrastTable() {
  // Read the live CSS variables so the table follows whichever theme is showing.
  const { resolvedTheme } = useTheme();
  const [rows, setRows] = useState<
    { text: string; fg: string; bg: string; min: number; ratio: number }[]
  >([]);
  useEffect(() => {
    const cs = getComputedStyle(document.documentElement);
    const v = (n: string) => cs.getPropertyValue(`--${n}`).trim();
    setRows(
      CONTRAST_PAIRS.map(([fg, bg, min, text]) => ({
        text,
        fg,
        bg,
        min,
        ratio: contrastRatio(v(fg), v(bg)),
      })),
    );
  }, [resolvedTheme]);
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b text-left text-xs text-muted-foreground">
          <th className="py-1.5 font-medium">Pair</th>
          <th className="py-1.5 font-medium">Used for</th>
          <th className="py-1.5 text-right font-medium">Ratio</th>
          <th className="py-1.5 text-right font-medium">Needs</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-b last:border-b-0">
            <td className="py-1.5 font-mono text-xs">
              {r.fg} on {r.bg}
            </td>
            <td className="py-1.5">{r.text}</td>
            <td className="tnum py-1.5 text-right">{r.ratio.toFixed(2)}</td>
            <td className="tnum py-1.5 text-right">
              {r.ratio >= r.min ? (
                <StatusBadge domain="connection" status="connected" label={`Pass ${r.min}:1`} />
              ) : (
                <StatusBadge domain="connection" status="error" label={`Fail ${r.min}:1`} />
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface Row {
  id: string;
  name: string;
  number: string;
  consent: string;
  spent: number;
  active: string;
}
const ROWS: Row[] = Array.from({ length: 400 }, (_, i) => ({
  id: String(i),
  name: ['Aarav Gupta', 'Meera Das', 'അനു മോൾ', 'राहुल शर्मा', 'سارة أحمد', 'முருகன்'][
    i % 6
  ] as string,
  number: `+9198000${String(10000 + i)}`,
  consent: ['opted_in', 'opted_out', 'unknown'][i % 3] as string,
  spent: (i * 137_000) % 9_000_000,
  active: new Date(Date.now() - i * 3_600_000 * 7).toISOString(),
}));

export function Gallery() {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dirty, setDirty] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const [search, setSearch] = useState('');
  const [step, setStep] = useState(1);
  const [loadingBtn, setLoadingBtn] = useState(false);

  const columns: Column<Row>[] = [
    {
      id: 'name',
      header: 'Name',
      required: true,
      sortValue: (r) => r.name,
      cell: (r) => (
        <span data-user-text dir="auto" className="font-medium">
          {r.name}
        </span>
      ),
    },
    { id: 'number', header: 'Number', cell: (r) => <span className="tnum">{r.number}</span> },
    {
      id: 'consent',
      header: 'Consent',
      cell: (r) => <StatusBadge domain="consent" status={r.consent} />,
    },
    {
      id: 'spent',
      header: 'Spent',
      align: 'right',
      sortValue: (r) => r.spent,
      cell: (r) => <Money micros={r.spent} currency="INR" />,
    },
    {
      id: 'active',
      header: 'Last active',
      sortValue: (r) => r.active,
      cell: (r) => <span className="tnum">{relativeTime(r.active, 'Asia/Kolkata')}</span>,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
      <PageHeader
        title="Design gallery"
        description={`The visual contract for ${BRAND.name}: tokens, primitives and patterns in every state. Switch themes here; both must look finished.`}
        breadcrumbs={[{ label: 'Dev' }, { label: 'Gallery' }]}
        actions={<ThemeSwitch />}
      />

      <Block title="Color tokens">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {TOKENS.map((t) => (
            <div key={t} className="flex items-center gap-2">
              <span
                className="size-8 shrink-0 rounded-md border"
                style={{ background: `var(--${t})` }}
                aria-hidden
              />
              <span className="min-w-0">
                <span className="block truncate text-xs font-medium">{t}</span>
                <span className="block truncate font-mono text-[11px] text-subtle-foreground">
                  --{t}
                </span>
              </span>
            </div>
          ))}
        </div>
      </Block>

      <Block title="Contrast (live from the tokens)">
        <ContrastTable />
      </Block>

      <Block title="Typography and scripts">
        <div className="grid gap-1">
          <p className="text-[30px] leading-tight font-semibold">Page title 30</p>
          <p className="text-2xl font-semibold">Heading 24</p>
          <p className="text-xl font-semibold">Page title 20</p>
          <p className="text-base font-semibold">Section title 16</p>
          <p className="text-sm">Body 14. The quick brown fox jumps over the lazy dog.</p>
          <p className="text-[13px] text-muted-foreground">Secondary 13, muted</p>
          <p className="text-xs text-subtle-foreground">Hint 12, subtle</p>
          <p className="tnum text-sm">Tabular 1,234,567.89 · 111,111.11 · 000,000.00</p>
          <p className="font-mono text-xs">
            wak_3f9a1c07b2d84e55_k8Jx0Qm… {'{ "event": "message.received" }'}
          </p>
        </div>
        <Separator className="my-4" />
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            ['Malayalam', 'നിങ്ങളുടെ ഓർഡർ തയ്യാറാണ്. ഇന്ന് വൈകുന്നേരം എടുക്കാം.'],
            ['Hindi', 'आपका ऑर्डर तैयार है। आज शाम को ले सकते हैं।'],
            ['Tamil', 'உங்கள் ஆர்டர் தயாராக உள்ளது. இன்று மாலை எடுத்துக்கொள்ளலாம்.'],
            ['Arabic (RTL)', 'طلبك جاهز. يمكنك استلامه هذا المساء.'],
            ['Mixed', 'Order #4821 تم الدفع ✓ — thanks 🙏'],
            ['Emoji', '🎂🎉 Happy birthday, Anu! 😍'],
          ].map(([label, text]) => (
            <div key={label} className="rounded-lg border p-3">
              <p className="mb-1 text-xs text-muted-foreground">{label}</p>
              <p data-user-text dir="auto" className="min-h-6 text-sm leading-relaxed">
                {text}
              </p>
            </div>
          ))}
        </div>
      </Block>

      <Block title="Buttons">
        <div className="flex flex-wrap items-center gap-2">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button variant="link">Link</Button>
          <Button disabled>Disabled</Button>
          <Button
            loading={loadingBtn}
            onClick={() => {
              setLoadingBtn(true);
              setTimeout(() => setLoadingBtn(false), 1500);
            }}
          >
            Save changes
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="xs">Extra small</Button>
          <Button size="sm">Small 32</Button>
          <Button>Default 36</Button>
          <Button size="lg">Large 44</Button>
          <Button size="icon" variant="secondary" aria-label="Add">
            <Plus />
          </Button>
          <Button variant="secondary">
            <Download /> Export <KeyboardShortcutHint keys={['Ctrl', 'E']} />
          </Button>
        </div>
      </Block>

      <Block title="Form controls">
        <div className="grid max-w-xl gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="g-name">Name</Label>
            <Input id="g-name" placeholder="Weekend offer" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="g-err">With an error</Label>
            <Input id="g-err" aria-invalid defaultValue="not-a-number" />
            <p className="text-sm text-danger">Enter a phone number with its country code.</p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="g-dis">Disabled</Label>
            <Input id="g-dis" disabled defaultValue="+91 98000 10005" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="g-ta">Message</Label>
            <Textarea id="g-ta" placeholder="Hi {{1}}, your order is ready." />
          </div>
          <Select defaultValue="utility">
            <SelectTrigger className="w-56" aria-label="Category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="marketing">Marketing</SelectItem>
              <SelectItem value="utility">Utility</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox defaultChecked /> Checked
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox /> Unchecked
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked="indeterminate" /> Some
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Switch defaultChecked /> Welcome message
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Switch /> Off
            </label>
          </div>
          <RadioGroup defaultValue="all" aria-label="Audience">
            <label className="flex items-center gap-2 text-sm">
              <RadioGroupItem value="all" /> All contacts
            </label>
            <label className="flex items-center gap-2 text-sm">
              <RadioGroupItem value="segment" /> A segment
            </label>
          </RadioGroup>
        </div>
      </Block>

      <Block title="Badges, avatars, tabs">
        <div className="flex flex-wrap gap-2">
          <Badge>Default</Badge>
          <Badge variant="secondary">Secondary</Badge>
          <Badge variant="outline">Outline</Badge>
          <Badge variant="success">Success</Badge>
          <Badge variant="warning">Warning</Badge>
          <Badge variant="danger">Danger</Badge>
          <Badge variant="info">Info</Badge>
          <Avatar>
            <AvatarFallback>AT</AvatarFallback>
          </Avatar>
        </div>
        <Tabs defaultValue="a" className="mt-4">
          <TabsList>
            <TabsTrigger value="a">Contacts</TabsTrigger>
            <TabsTrigger value="b">Segments</TabsTrigger>
          </TabsList>
        </Tabs>
      </Block>

      <Block title="StatusBadge (every domain)">
        <div className="grid gap-3">
          {(Object.keys(STATUS_SAMPLES) as StatusDomain[]).map((d) => (
            <div key={d} className="flex flex-wrap items-center gap-2">
              <span className="w-24 text-xs text-muted-foreground">{d}</span>
              {STATUS_SAMPLES[d].map((s) => (
                <StatusBadge key={s} domain={d} status={s} />
              ))}
            </div>
          ))}
          <div className="flex items-center gap-2">
            <span className="w-24 text-xs text-muted-foreground">unknown</span>
            <StatusBadge domain="template" status="some_new_meta_status" />
          </div>
        </div>
      </Block>

      <Block title="Alerts">
        <div className="grid gap-3">
          <Alert variant="info">
            <AlertTitle>Template review</AlertTitle>
            <AlertDescription>Edits to a submitted template go to Meta first.</AlertDescription>
          </Alert>
          <Alert variant="success">
            <AlertTitle>Connected</AlertTitle>
            <AlertDescription>Your number is ready to send and receive.</AlertDescription>
          </Alert>
          <Alert variant="warning">
            <AlertTitle>Low balance</AlertTitle>
            <AlertDescription>
              Free replies still work. Add funds to send templates.
            </AlertDescription>
          </Alert>
          <Alert variant="destructive">
            <AlertTitle>Campaign paused</AlertTitle>
            <AlertDescription>The number's quality dropped to low.</AlertDescription>
          </Alert>
        </div>
      </Block>

      <Block title="Overlays">
        <div className="flex flex-wrap gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary">Dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New contact</DialogTitle>
                <DialogDescription>Dialogs use 14px radius and the only shadow.</DialogDescription>
              </DialogHeader>
              <Input placeholder="Name" aria-label="Name" />
            </DialogContent>
          </Dialog>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="secondary">Sheet</Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Contact details</SheetTitle>
                <SheetDescription>Slides in from the edge on phones.</SheetDescription>
              </SheetHeader>
            </SheetContent>
          </Sheet>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="secondary">Popover</Button>
            </PopoverTrigger>
            <PopoverContent>Short explanations and small forms.</PopoverContent>
          </Popover>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary">Menu</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Edit</DropdownMenuItem>
              <DropdownMenuItem>Duplicate</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="secondary" size="icon" aria-label="Delete">
                <Trash2 />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Delete template</TooltipContent>
          </Tooltip>
          <Button variant="destructive" onClick={() => setConfirm(true)}>
            ConfirmDialog
          </Button>
        </div>
        <ConfirmDialog
          open={confirm}
          onOpenChange={setConfirm}
          title="Delete template weekend_offer?"
          description="Customers can no longer be sent this template. This cannot be undone."
          confirmLabel="Delete template"
          destructive
          typeToConfirm="weekend_offer"
          onConfirm={() => setConfirm(false)}
        />
        <div className="mt-4 max-w-md overflow-hidden rounded-xl border shadow-overlay">
          <Command>
            <CommandInput placeholder="Search or jump to…" />
            <CommandList>
              <CommandEmpty>No results.</CommandEmpty>
              <CommandGroup heading="Pages">
                <CommandItem>
                  Inbox <CommandShortcut>G I</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  Contacts <CommandShortcut>G C</CommandShortcut>
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </div>
      </Block>

      <Block title="Chat: bubbles, ticks, window">
        <div className="grid max-w-xl gap-2 rounded-lg bg-background p-4">
          <div className="max-w-[80%] justify-self-start rounded-lg border bg-bubble-in px-3 py-2 text-sm">
            <p data-user-text dir="auto">
              Can I pay by UPI on delivery?
            </p>
            <p className="tnum mt-0.5 text-right text-[11px] text-muted-foreground">8:20 am</p>
          </div>
          <div className="max-w-[80%] justify-self-end rounded-lg bg-bubble-out px-3 py-2 text-sm">
            <p className="text-xs font-medium text-primary">Demo Agent</p>
            <p data-user-text dir="auto">
              Yes, the rider carries a QR code for UPI.
            </p>
            <p className="tnum mt-0.5 flex items-center justify-end gap-1 text-[11px] text-muted-foreground">
              8:23 am <CheckCheck className="size-3.5 text-info" aria-label="Read" />
            </p>
          </div>
          <div className="max-w-[80%] justify-self-end rounded-lg border border-dashed border-warning bg-bubble-note px-3 py-2 text-sm text-bubble-note-foreground">
            <p className="flex items-center gap-1 text-xs font-medium">
              <Lock className="size-3" aria-hidden /> Only your team sees this
            </p>
            <p data-user-text dir="auto">
              Check if the rider has change.
            </p>
          </div>
          <div className="flex items-center gap-4 pt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="size-3.5" /> Queued
            </span>
            <span className="flex items-center gap-1">
              <Check className="size-3.5" /> Sent
            </span>
            <span className="flex items-center gap-1">
              <CheckCheck className="size-3.5" /> Delivered
            </span>
            <span className="flex items-center gap-1 text-info">
              <CheckCheck className="size-3.5" /> Read
            </span>
            <StatusBadge domain="delivery" status="failed" />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <StatusBadge domain="connection" status="connected" label="Window closes in 15 h 0 min" />
          <StatusBadge domain="template" status="paused" label="Window closes in 1 h 20 min" />
          <StatusBadge domain="campaign" status="failed" label="Window closed 3 h ago" />
        </div>
      </Block>

      <Block title="Metrics and usage">
        <MetricRow>
          <StatCard label="Delivery rate" value="98.4%" hint="1,204 of 1,223 sent" />
          <StatCard label="Median response" value="14 min" hint="Across 93 replies" />
          <StatCard label="Open conversations" value="8" />
          <StatCard label="Wallet" value={<Money micros={1_000_000_000} currency="INR" />} />
        </MetricRow>
        <div className="mt-4 grid max-w-md gap-4">
          <UsageMeter label="Contacts" used={420} limit={1000} />
          <UsageMeter label="Seats" used={4} limit={5} />
          <UsageMeter label="WhatsApp numbers" used={1} limit={1} />
          <UsageMeter label="API calls" used={1200} limit={null} />
        </div>
      </Block>

      <Block title="Empty, error, plan-locked, loading">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border">
            <EmptyState
              title="No templates yet"
              description="Templates are the approved messages you can send outside the 24-hour window."
              action={<Button size="sm">New template</Button>}
              compact
            />
          </div>
          <div className="rounded-lg border">
            <EmptyState variant="filtered" onClearFilters={() => undefined} compact />
          </div>
          <div className="rounded-lg border">
            <EmptyState variant="no-permission" compact />
          </div>
          <div className="rounded-lg border">
            <ErrorState error={new TypeError('x')} onRetry={() => undefined} compact />
          </div>
          <div className="rounded-lg border">
            <PlanGate
              feature="Flows"
              unlocks="Build chatbot flows that answer, collect details and hand over to your team."
              plan="Starter"
              compact
            />
          </div>
          <div className="grid gap-2 rounded-lg border p-4">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      </Block>

      <Block title="FormSection with sticky save bar">
        <div className="max-w-xl rounded-lg border p-4">
          <FormSection
            dirty={dirty}
            onSave={() => setDirty(false)}
            onDiscard={() => setDirty(false)}
            className="[&_div[role=region]]:static [&_div[role=region]]:-mx-4 [&_div[role=region]]:-mb-4"
          >
            <div className="grid gap-1.5">
              <Label htmlFor="g-welcome">Welcome message</Label>
              <Input
                id="g-welcome"
                defaultValue="Hi! Thanks for messaging."
                onChange={() => setDirty(true)}
              />
            </div>
          </FormSection>
        </div>
      </Block>

      <Block title="Secrets and copy">
        <div className="grid max-w-xl gap-3">
          <CopyField
            label="Webhook address"
            value="https://api.example.com/integrations/hooks/9f2c1b…"
          />
          <SecretReveal
            label="API key"
            value="wak_3f9a1c07b2d84e55_k8Jx0QmZ2vTn4Lp9"
            onDone={() => undefined}
          />
        </div>
      </Block>

      <Block title="Stepper and formatting">
        <Stepper steps={['Audience', 'Template', 'Schedule', 'Review']} current={step} />
        <div className="mt-3 flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => setStep((s) => Math.max(0, s - 1))}>
            Back
          </Button>
          <Button size="sm" onClick={() => setStep((s) => Math.min(3, s + 1))}>
            Next
          </Button>
        </div>
        <ul className="tnum mt-4 grid gap-1 text-sm text-muted-foreground">
          <li>{formatDate('2026-11-12T12:00:00Z', 'Asia/Kolkata')}</li>
          <li>{formatDateTime('2026-11-12T13:26:00Z', 'Asia/Kolkata')}</li>
          <li>
            {formatDuration(8_100)} · {formatDuration(42)} · {formatDuration(900)}
          </li>
          <li>
            <Money micros={-1_500_000} currency="INR" /> ·{' '}
            <Money micros={2_500_000} currency="INR" signed />
          </li>
        </ul>
      </Block>

      <Block title="FilterBar, SavedViewMenu, DataTable (400 rows, virtualized)">
        <FilterBar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search name or number"
          chips={
            search
              ? [{ id: 's', label: `Search: ${search}`, onRemove: () => setSearch('') }]
              : [{ id: 'c', label: 'Consent: Opted in', onRemove: () => undefined }]
          }
          onClear={() => setSearch('')}
          trailing={
            <SavedViewMenu
              views={[{ id: '1', name: 'VIP customers' }]}
              activeId="1"
              onSelect={() => undefined}
              onSave={() => undefined}
            />
          }
          className="mb-3"
        />
        <DataTable
          caption="Sample contacts"
          columns={columns}
          rows={ROWS.filter(
            (r) => r.name.toLowerCase().includes(search.toLowerCase()) || r.number.includes(search),
          )}
          rowKey={(r) => r.id}
          selectable
          selectedIds={selected}
          onSelectionChange={setSelected}
          bulkActions={(ids) => (
            <>
              <Button size="sm" variant="secondary">
                Tag
              </Button>
              <Button size="sm" variant="secondary">
                Export {ids.length}
              </Button>
              <Button size="sm" variant="destructive">
                Delete
              </Button>
            </>
          )}
          virtualize
          height={360}
          hasMore
          onLoadMore={() => undefined}
          empty={<EmptyState variant="filtered" onClearFilters={() => setSearch('')} compact />}
        />
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <DataTable
            caption="Loading sample"
            columns={columns}
            rows={[]}
            rowKey={(r) => r.id}
            loading
            height={200}
          />
          <DataTable
            caption="Error sample"
            columns={columns}
            rows={[]}
            rowKey={(r) => r.id}
            error={new TypeError('x')}
            onRetry={() => undefined}
            height={200}
          />
        </div>
      </Block>

      <p className="py-8 text-xs text-subtle-foreground">
        Relative time sample: {relativeTime(new Date(Date.now() - 5 * 60_000), 'UTC')},{' '}
        {relativeTime(new Date(Date.now() - 26 * 3_600_000), 'UTC')}.
      </p>
    </div>
  );
}
