# UI design plan (UI-0)

Status: **proposal, awaiting approval.** No product code has been changed. Evidence for every claim about the current UI is in `docs/ui/audit.md` and `docs/ui/screens/ui0-before/`.

## 1. Direction in one paragraph

A quiet, cool-gray workspace with one deep teal-green accent. The chrome recedes; the customer's message, the contact and the money are the loudest things. Structure comes from alignment, spacing and one hairline border, not from boxes: the current UI puts almost every section in a rounded, shadowed card, and the redesign removes that. The inbox is the one place that gets extra care (bubbles, density, composer, window state). Everything else is disciplined and repeats the same few page patterns.

## 2. Palette

Named values, both themes. Every pair below was computed with the WCAG relative-luminance formula; nothing here is eyeballed. UI-1 turns the same check into a test over the real CSS tokens, so the numbers cannot drift from the code.

| Token               | Light     | Dark      | Use                                                                          |
| ------------------- | --------- | --------- | ---------------------------------------------------------------------------- |
| `background`        | `#F6F8FA` | `#0D1217` | App canvas behind panels                                                     |
| `surface`           | `#FFFFFF` | `#141A20` | Tables, forms, panels, sidebar                                               |
| `surface-raised`    | `#FFFFFF` | `#1A222A` | Menus, popovers, dialogs (the only elements with a shadow)                   |
| `border`            | `#DDE3E9` | `#26303A` | Hairline dividers (decorative, exempt from 3:1)                              |
| `border-strong`     | `#79858F` | `#6B7885` | Input, checkbox, radio boundaries: **3.5 to 3.9 : 1** on every surface       |
| `foreground`        | `#14191F` | `#E8EDF1` | Body text, 16.6 : 1 and 16.0 : 1 on `background`                             |
| `muted-foreground`  | `#4D5A67` | `#A3AFBB` | Secondary text, 7.1 and 7.9 : 1                                              |
| `subtle-foreground` | `#657281` | `#8A97A4` | Timestamps, hints, 4.9 and 5.9 : 1 (never smaller than 12px)                 |
| `primary`           | `#0A6B5C` | `#3CC2A8` | Primary buttons, selection, links, focus ring (6.4 and 7.9 : 1 on `surface`) |
| `primary-hover`     | `#085A4D` | `#5CD3BC` |                                                                              |
| `on-primary`        | `#FFFFFF` | `#04211C` | Text on `primary`, 6.4 and 7.6 : 1                                           |
| `accent-subtle`     | `#E2F2EE` | `#10312B` | Selected row, active nav item; primary text on it is 5.6 and 6.3 : 1         |

Semantic, each as strong text plus subtle background (all text/background pairs at least 4.9 : 1):

|           | Light text / bg       | Dark text / bg        |
| --------- | --------------------- | --------------------- |
| `success` | `#16764A` / `#E3F4EA` | `#4CC38A` / `#12301F` |
| `warning` | `#8A5A00` / `#FBF0D3` | `#E3B341` / `#3A2F0F` |
| `danger`  | `#B42318` / `#FCE8E6` | `#F47067` / `#3D1715` |
| `info`    | `#1D5FC7` / `#E4EEFC` | `#6CA8FF` / `#14284A` |

WhatsApp-specific:

| Token         | Light                                                                                                                                                            | Dark      | Notes                                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------- |
| `bubble-in`   | `#FFFFFF` + `border`                                                                                                                                             | `#1A222A` | Customer messages                                                                                             |
| `bubble-out`  | `#D8F0E8`                                                                                                                                                        | `#14463D` | Our messages; a teal tint of `primary`, not WhatsApp's green. Text 14.8 and 9.0 : 1                           |
| `bubble-note` | `#FFF3C4` + dashed `warning` border + lock icon + "Only your team sees this"                                                                                     | `#3A3010` | Notes differ from messages in color, border style, icon and label, so no single cue carries it. Text 10.1 : 1 |
| ticks         | queued/sending: clock, `subtle`; sent: one check, `subtle`; delivered: two checks, `muted`; read: two checks, `info`; failed: alert icon, `danger` + reason text |           | Shape differs per state, so color is never alone                                                              |
| window        | open: `success` chip with remaining time; closing soon (under 2 h): `warning`; closed: `danger` + locked composer                                                |           |                                                                                                               |

Why teal-green: it nods to WhatsApp without copying it. Today's primary is `oklch(0.52 0.14 155)`, about `#007F43`, a pure green that already passes AA (about 5.1 : 1 with white text), so contrast is not the reason to change it. The reasons are that it is the same hue family as `success` (a green "Opted in" pill and a green primary button read as the same signal) and that on a neutral gray canvas it looks like a stock green. The new primary is shifted toward blue (teal), so `success` stays green and `primary` stays the brand. The neutrals are cool and slightly blue so the teal reads as the one distinctive note.

Chart: the dashboard SVG keeps its validated blue/orange pair for series; the dataviz validator is re-run against the new `surface` in both themes in UI-1 and again in UI-4. If the validator rejects a series color on the new surface, the series color changes, not the surface.

## 3. Typography

- **UI face: IBM Plex Sans** via `next/font/google`, weights 400, 500, 600. Chosen because it has real tabular numerals (money, counts, timestamps line up), a distinctly engineered but friendly voice (not the Inter/Geist default every template ships), and a closely matching Devanagari and Arabic sibling.
- **Mono: IBM Plex Mono**, 400 only, for API keys, webhook payloads, JSON, IDs, wa_id.
- **Script fallbacks (product requirement):** `IBM Plex Sans Devanagari`, `IBM Plex Sans Arabic`, `Noto Sans Malayalam`, `Noto Sans Tamil`, then `system-ui`. `next/font` serves these as unicode-range subsets, so a browser only downloads Malayalam when Malayalam text appears. The font stack lives in one CSS variable, so adding Bengali or Telugu later is one line.
- Message bodies, contact names, conversation previews and notes get `dir="auto"` and `unicode-bidi: plaintext`. Fixed-height rows use `min-height` and `line-height: 1.5` minimum so tall scripts are not clipped.
- Scale (px): 12, 13, 14 (base), 16, 20, 24, 30. Headings: page title 20/600 (24 on auth and empty states only), section title 16/600, labels 13/500, table text 13 or 14 by density. Prose capped at `max-w-[68ch]`.
- `font-variant-numeric: tabular-nums` on a `.tnum` utility, applied by `Money`, `RelativeTime`, `StatCard`, and every table cell with numbers.

## 4. Space, radius, elevation, motion

- 4px grid. Page gutter 24 (desktop) and 16 (mobile). Section gap 32, field gap 16, control height 32 (compact) / 36 (default) / 44 (touch, mobile).
- Radius: controls 6, panels 10, dialogs/popovers 14. Panels: border only, **no shadow**. Shadow only on `surface-raised` overlays.
- z-index scale: base 0, sticky 10, drawer 30, overlay 40, toast 50.
- Motion: 120 ms for hover/press color, 200 ms for open/close of menus, sheets, dialogs. Nothing animates on page load or on hover of passive elements. `prefers-reduced-motion` turns durations to 0 for everything but opacity.
- Focus: 2px `primary` ring with 2px offset, 3:1 against both `surface` and `background`.

## 5. Information architecture and shell

```
┌────────────┬──────────────────────────────────────────────────────────┐
│ ▣ Product  │  Contacts / Segments                       🔔   ?   (AV) │  top bar: breadcrumb, bell, help, user
│ Demo Bakery▾│  ┌ banner stack (verify, trial, low balance, reconnect) ┐ │  dismissible where safe
│ ⌕ Search ⌘K│  └──────────────────────────────────────────────────────┘ │
│            │                                                          │
│ Dashboard  │   page content (one of 4 page patterns, section 6)       │
│ Inbox   (3)│                                                          │
│ Contacts   │                                                          │
│ Campaigns  │                                                          │
│ Templates  │                                                          │
│ Flows      │                                                          │
│ Integrations│                                                         │
│ Wallet ₹842│                                                          │
│ ────────── │                                                          │
│ Help       │                                                          │
│ Settings   │                                                          │
│ ◂ collapse │                                                          │
└────────────┴──────────────────────────────────────────────────────────┘
```

- Sidebar 232 px, collapses to 56 px icons (state in `localStorage`, not sensitive), becomes a left drawer under 768 px. Plus a **bottom bar on mobile** with Inbox, Contacts, Campaigns, Dashboard, More (opens the drawer).
- Org switcher moves into the sidebar header (it is a workspace control, not a page control), freeing the top bar for breadcrumbs.
- Permission rules from the brief: hidden when the user lacks the permission; plan-locked items stay visible with a lock and open `PlanGate`.
- **Reports** is not in the brief's sidebar. Today it is a top-level item. Proposal: Dashboard gets tabs `Overview | Reports | Ad attribution` (those are three routes today: `/dashboard`, `/reports`, `/dashboard/ads`; URLs stay). Needs your OK (question 2).
- Sub-navigation: Contacts has `Contacts | Segments`; Campaigns has `Broadcasts | Drip sequences`. Shown as tabs in `PageHeader`, not extra sidebar rows, so the sidebar stays at 8 items.
- **Settings** gets its own layout, grouped:
  - Workspace: General, Team, Security, Audit log, Privacy
  - WhatsApp: Numbers (`/settings/whatsapp`), Channels, Inbox, Contacts, Automation, AI assistant, WhatsApp tools
  - Developers: API keys, Webhooks
  - Billing: Plan and billing
    Channels, WhatsApp tools and Privacy are not in the brief's list; the placement above is my default (question 2).
- Command palette (shadcn `command`, the only new component dependency): pages, contacts search, "Create template", "Create campaign", "New conversation", theme switch. Results are filtered by permission.
- Shortcuts: `Ctrl/Cmd+K` palette, `?` shortcut dialog, `g` then `i/c/t/…` go-to chords active only when focus is not in an input, `Ctrl/Cmd+Enter` send, `Esc` closes.
- Chrome that exists today and moves: org switcher (to sidebar), bell and user menu (top bar), availability checkbox (user menu, becomes a switch), call bar and impersonation banner (banner stack, impersonation stays non-dismissible).

## 6. Page patterns (four, reused everywhere)

1. **Workbench** (inbox, flow builder): full-bleed, own scrolling regions, no page header.
2. **List page** (contacts, templates, campaigns, flows, integrations, ledgers, audit): `PageHeader` → `FilterBar` → `DataTable` → footer with count and "Load more". Content width: full.
3. **Detail page** (contact, campaign, flow runs, integration): `PageHeader` with breadcrumb and status → two-column body (main + 320 px aside). Width: full, main capped at 880.
4. **Form page** (all settings, new template, new campaign): `PageHeader` → `FormSection`s separated by hairlines (no cards) → sticky save bar. Width: 720 for settings, 880 for builders.

Today the "before" screenshots show at least four content widths (full-width tables, a centered ~976 px dashboard, a ~1024 px settings layout, a centered ~624 px form) and a different left edge for the page title on each (see the audit); these four patterns replace them.

### Wireframe: inbox

```
┌ list 340 ────────────────┬ thread (flex) ───────────────────────────┬ details 320 (toggle) ┐
│ Inbox            ● Live  │ (AT) Arjun Thomas      +91 98000 10005   │ Arjun Thomas   Opted │
│ ⌕ Search conversations   │ via +91 98000 00001 · Open ▾ · Assign ▾  │ +91 98000 10005  out │
│ Mine 4 │ Unassigned 2 │All│ ──────────────────────────────────────── │ ───────────────────  │
│ Open ▾  Labels ▾         │            Today                          │ Consent  ⊘ Opted out │
│ ──────────────────────── │  ┌────────────────────────┐               │   since 6 Nov · STOP │
│ (AT) Arjun Thomas  7:28p │  │ Can I pay by UPI?      │ 8:20          │ Tags  VIP  Wholesale │
│  So glad you liked it…   │  └────────────────────────┘               │ Fields               │
│  🔴 Overdue   ◔ Agent    │            ┌─────────────────────────┐    │  City     Kochi      │
│ (AN) Arjun Nair    6:56p │            │ Yes, the rider carries… │    │ Notes (2)            │
│  Of course. Which…    ③  │            │ 8:23 ✓✓ Demo Agent      │    │ Recent campaigns     │
│ …virtualized…            │            └─────────────────────────┘    │ [Open contact]       │
│                          │  ╔ 🔒 Only your team sees this ═══════╗   │                      │
│                          │  ║ Check if rider has change          ║   │                      │
│                          │  ╚════════════════════════════════════╝   │                      │
│                          │ ↓ 2 new messages                          │                      │
│                          │ ┌ Reply │ Note ─────── ◷ Window 15h 0m ──┐│                      │
│                          │ │ Type a message…  / canned              ││                      │
│                          │ │ 📎 ▤ Template  ✦ AI           ⌃↵ Send ││                      │
│                          │ └────────────────────────────────────────┘│                      │
└──────────────────────────┴───────────────────────────────────────────┴──────────────────────┘
Window closed: composer is replaced by "The 24-hour window closed 3 h ago. Free-form replies are
off until the customer writes. [Send template]"
Mobile: list → thread (back arrow) → details (sheet from the header).
```

Changes from today: search and label filter in the list (today there is neither), avatars, Mine/Unassigned with counts, a single status control, "Window" chip always visible instead of tiny grey text, a distinct note style, a "new messages" pill, template action in the composer.

### Wireframe: table page (contacts)

```
Contacts                                              [Import] [Export] [New contact]
Contacts │ Segments
⌕ Search name, number, email   Consent ▾  Tags ▾  Segment ▾  + Add filter   ▤ Density  ☰ Columns
[Opted in ×] [VIP ×]  Clear filters                                   Saved views ▾
────────────────────────────────────────────────────────────────────────────────────
☐  Name ▴            Number            Consent        Tags             Last active
☐  Aarav Gupta       +91 98000 10033   ● Opted in     VIP Wholesale +1  12 Nov
…virtualized…
────────────────────────────────────────────────────────────────────────────────────
60 contacts                                                              Load more
Selected: 3   [Tag ▾] [Opt in…] [Export] [Delete]                       ✕   (bar replaces header on select)
```

### Wireframe: settings page

```
Settings  ›  Automation
┌ Workspace        ┐   Auto-replies
│  General         │   Keyword rules and the welcome message.
│  Team            │   ─────────────────────────────────────────────
│  Security        │   Welcome message                      [switch]
│  Audit log       │   Sent once when a customer first writes.
│  Privacy         │   [ Hi! Thanks for messaging…           ]
│ WhatsApp         │   ─────────────────────────────────────────────
│  Numbers         │   Business hours                       [switch]
│  Inbox           │   …
│  Contacts        │
│ ▸ Automation     │
│  AI assistant    │
│ Developers       │   ┌ sticky ───────────────────────────────────┐
│ Billing          │   │ You have unsaved changes  [Discard] [Save changes] │
└──────────────────┘   └───────────────────────────────────────────┘
```

### Wireframe: campaign wizard

```
New broadcast                                                  Save draft   ✕
① Audience ─── ② Template ─── ③ Schedule ─── ④ Review          (a real sequence: Stepper)
─────────────────────────────────────────────────────────────────────────────
 Review                                         │ Cost
 Number      +91 98000 00001                    │ Estimated      ₹ 1,420.00
 Template    diwali_offer (Marketing, en)       │ Wallet         ₹ 2,000.00
 Audience    Segment: VIP (412 contacts)        │ Remaining      ₹   580.00
 Will send   380                                │ ───────────────────────
 Skipped     32                                 │ ⚠ 24 opted out · 6 no consent · 2 missing value
             └ see reasons                      │ Funds are held when you start.
                                                │            [ Start campaign ]
```

## 7. Components

Primitives (restyle shadcn, in `apps/web/src/components/ui`): Button (5 variants, 3 sizes, `loading`), Input, Textarea, Select, Combobox, Checkbox, Radio, Switch, Tabs, Dialog, Sheet, Popover, DropdownMenu, Tooltip, Toast (sonner), Badge, Avatar, Skeleton, Separator, Command. Missing today and to be added with shadcn: Sheet, Popover, Tooltip, Switch, Checkbox, Textarea, Command, Radio.

Patterns (in `apps/web/src/components/patterns`; `packages/ui` is an empty stub exporting a constant, so I will not put anything there unless a second app needs it): `PageHeader`, `DataTable`, `FilterBar`, `SavedViewMenu`, `EmptyState` (first use, filtered, no permission), `ErrorState`, `PlanGate`, `StatusBadge`, `StatCard`/`MetricRow`, `UsageMeter`, `Money`, `RelativeTime`, `FormSection` with sticky save bar and unsaved-changes guard, `ConfirmDialog` (replaces the ten `window.confirm` calls), `CopyField`, `SecretReveal`, `Stepper`, `KeyboardShortcutHint`, `Section` (hairline-separated block, replaces card-on-card).

Support modules: `lib/errors.ts` (error code to human text, one place), `lib/status.ts` (status to label, tone, icon, one place; replaces four scattered mappings), `lib/format.ts` (dates and times in the organization's time zone, one place; replaces about 80 raw `toLocale*String` calls, which is why the contacts table shows `11/12/2026`, `6:56 PM` and `Yesterday` side by side), `lib/brand.ts` (product name and logo, with the single `TODO(branding)`).

Dev gallery: `/dev/gallery`, a route that calls `notFound()` unless `NODE_ENV !== 'production'`; every primitive and pattern, both themes, all states, plus a contrast table computed live from the tokens.

## 8. Self-review against section 4 (what I changed)

I re-read this plan looking for "what I would write for any SaaS":

- First draft had **Inter** and a violet-leaning accent. Both are the template default. Replaced with IBM Plex Sans (for tabular numerals and Devanagari/Arabic siblings) and the teal derived from the existing brand green.
- First draft kept **cards** with a lighter shadow. That is the "every section in a rounded card" tell, and the audit shows 43 files do exactly that. Replaced with hairline-separated `Section`s; only overlays get a shadow.
- First draft had **stat cards with large numbers** at the top of the dashboard. Changed to a compact `MetricRow` (one container, dividers, small delta text) with the chart as the hero, as the brief asks.
- First draft used **colored badges for everything** (consent, status, tags). Changed: tags stay neutral with a small color dot, `StatusBadge` is subtle-background plus icon plus text, and the solid saturated red/green pills seen on the contacts screen are gone.
- First draft's stepper numbered the **settings sections**. Removed: numbers only appear in the campaign and connect wizards, which are real sequences.
- Removed hover motion on cards and rows; only color changes at 120 ms.
- The "Help" item needs a destination; there is no help route today. Plan: it opens `docs/user-guide.md` content later; for now it opens the shortcut dialog and a link set in `lib/brand.ts` (question 5).

What still risks looking generic: the sidebar plus top bar skeleton is the standard SaaS one. I kept it on purpose (users of Wati, Gallabox and Front expect it, and the brief asks for it); the distinctiveness is carried by the inbox, the note/window/consent treatments, and the density rules.

## 9. Proposed phase adjustments

1. **UI-1 also lands the screenshot-diff command and the contrast gallery test**, so each later phase can compare against `ui0-before`.
2. **Move the console pages (`/partner`, `/admin`, 1,784 lines in two files) into UI-5** explicitly: they are not in the brief's phase list but share the shell and tables.
3. **Split UI-3**: inbox first (largest risk, owns the performance gate), then contacts and templates. Same phase gate, two commits.
4. **`flows/[id]` node-form is 1,405 lines in one file**; UI-4 splits it by step type as part of restyling so each form can use `FormSection`. No behavior change.
5. The brief asks e2e to stay green. The suite needs a fresh environment each run (CLAUDE.md, known gaps) and builds in about 10 minutes here, so I will run the full suite once per phase and targeted specs while iterating.

## 10. Questions

1. **Product name.** The UI says "WhatsApp CRM". Using "WhatsApp" in a product name can conflict with Meta's brand rules. What is the real name? I will put it in `lib/brand.ts` either way.
2. **Navigation placement.** OK to (a) fold Reports and Ad attribution into Dashboard as tabs, and (b) place Channels, WhatsApp tools and Privacy as in section 5?
3. **Fonts.** OK with IBM Plex Sans/Mono plus Noto for Malayalam and Tamil, loaded from Google Fonts at build time by `next/font` (self-hosted in the output, no runtime request to Google)?
4. **Mobile bottom bar** with Inbox, Contacts, Campaigns, Dashboard, More. Agents are the mobile users; should Inbox be first and the default landing page for agents on a phone?
5. **Help item.** No help content or URL exists. Is a link to external docs coming, or should Help only open the shortcuts dialog for now?
