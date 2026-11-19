# UI audit (UI-0)

Date: 2026-11-19. Scope: `apps/web` (126 `.tsx` files, about 25,000 lines including `lib`). Evidence: the source, a production build, and 152+ screenshots in `docs/ui/screens/ui0-before/` (every static route plus open detail screens, light and dark, 1440x900 and 390x844) taken on the seeded demo org after `pnpm db:demo`. Numbers below come from `grep` over `apps/web/src` unless stated.

The brief's hypothesis was "inconsistent spacing, one-off layouts, mixed table and form patterns, and a flat navigation". The audit confirms the navigation, layout and pattern points. It does **not** confirm a wholesale mess: tokens exist, shadcn primitives are used consistently where present (`Button` in 82 files, `Skeleton` in 39), and the data layer and permission gating are clean. The problem is missing structure, not careless code.

## 1. Routes

| Group               | Routes                                                                                                                                                                                                                                                                                                         | Notes                                                                                                                                                                                                                                 |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth `(auth)`       | `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/verify-email`, `/invite`, `/data-deletion`                                                                                                                                                                                                       | Bare centered card on a gray page, logo above. No product panel. 2FA is a step inside `login-form.tsx`: one plain 6-character text input (paste works, but it is not a code input, and nothing submits when the sixth digit arrives). |
| App `(app)`         | `/dashboard`, `/dashboard/ads`, `/reports`, `/inbox`, `/contacts`, `/contacts/[id]`, `/contacts/segments`, `/templates`, `/templates/new`, `/templates/[id]`, `/campaigns`, `/campaigns/new`, `/campaigns/[id]`, `/campaigns/drips`, `/flows`, `/flows/[id]`, `/integrations`, `/integrations/[id]`, `/wallet` | The brief's list is missing `/reports` and `/dashboard/ads`.                                                                                                                                                                          |
| Settings            | `/settings/general`, `team`, `whatsapp`, `channels`, `whatsapp-tools`, `inbox`, `automation`, `ai`, `contacts`, `billing`, `api-keys`, `webhooks`, `security`, `audit`, `privacy`, and `/settings` (redirect)                                                                                                  | **15 items in one flat list.** `channels`, `whatsapp-tools` and `privacy` are not in the brief's settings groups.                                                                                                                     |
| Console `(console)` | `/partner`, `/admin`                                                                                                                                                                                                                                                                                           | Separate shell (`console-shell.tsx`). Two files of 710 and 1,074 lines. Not in the brief's route list or phases.                                                                                                                      |
| Public              | `/widget/[key]` (website chat iframe), `/health`, `/` (redirect)                                                                                                                                                                                                                                               | The widget uses hard-coded `neutral-*` colors on purpose (it is embedded in other sites), but nothing says so.                                                                                                                        |

Biggest files (lines): `flows/builder/node-form.tsx` 1,405; `(console)/admin/page.tsx` 1,074; `settings/automation/page.tsx` 804; `contacts/[id]/page.tsx` 644; `templates/template-form.tsx` 686; `settings/whatsapp-tools/page.tsx` 577; `campaigns/[id]/page.tsx` 528; `settings/billing/page.tsx` 482. These pages inline their sections, which is why there are no shared section or form patterns.

## 2. Shell and navigation (`components/app/app-shell.tsx`)

- Flat sidebar of 10 items: Dashboard, Reports, Inbox, Contacts, Templates, Campaigns, Flows, Integrations, Wallet, Settings. No grouping, no unread badge, no wallet balance, no collapse, no search.
- **No mobile navigation.** The sidebar is `hidden md:flex`, and there is no drawer or bottom bar, so below 768 px the user cannot reach any page except by typing a URL. (Already listed in CLAUDE.md known gaps.)
- Org switcher sits in the top bar; the top bar has no breadcrumb or page context. Bell and user menu on the right.
- Banner stack (impersonation, verify email, call bar, trial, low balance, reconnect) renders as full-width strips between the top bar and content, each one with its own hand-written palette classes (see section 5), so three simultaneous banners push content down by up to ~150 px.
- Dead code: the `soon` branch in `NAV` (no item sets it).
- `h-screen` on the shell and auth layout: on phones this ignores the browser UI and clips the bottom (should be `dvh`).
- The suspended and no-org states are inline in the shell; they are plain text with no designed layout.

## 3. Page layout and headers

Measured on the screenshots (1440 px wide):

| Page              | Title left edge | Content width                     |
| ----------------- | --------------- | --------------------------------- |
| Contacts          | 264 px          | full width (1152)                 |
| Templates, Wallet | 328 px          | about 1024, centered              |
| Dashboard         | 352 px          | about 976, centered               |
| New campaign      | 528 px          | about 624, centered               |
| Settings          | 328 px          | about 1024 with its own inner nav |

- The page title is a bare `<h1>` with five different class strings (`text-2xl` ×14, `text-xl` ×6, `text-lg` ×2, `text-base`, `mt-4 text-lg`). There is no `PageHeader`: actions, descriptions and sub-links are placed ad hoc (on the dashboard, "Ad attribution" floats between the title and the time-zone note; on contacts, "Segments" is a ghost button next to "Import").
- The inbox cancels the shell padding with `-m-6 h-[calc(100%+3rem)]`, a layout hack tied to the shell's padding value.
- Settings layout (`settings/layout.tsx`): 15 links in a flat sidebar inside the content area, so the app has two stacked left navigations on settings pages (sidebar plus settings nav).

## 4. Primitives

`components/ui` has 15 shadcn components: alert, avatar, badge, button, card, dialog, dropdown-menu, input, label, select, separator, skeleton, sonner, table, tabs.

Missing, and replaced by hand-made or native elements:

| Missing                          | Current workaround                                                                                                                                                                                |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Checkbox, Switch                 | 12 files use a native `<input type="checkbox">` (the screenshots show the browser-default blue checkbox on the automation page, which is the only blue in the app outside the chart)              |
| Textarea                         | 8 files use a raw `<textarea>`                                                                                                                                                                    |
| Select                           | 4 files use a native `<select>` next to 21 files using the shadcn one                                                                                                                             |
| Sheet, Popover, Tooltip, Command | none; icon-only buttons have no tooltips; no mobile drawer exists; no command palette                                                                                                             |
| Confirm dialog                   | **10 `window.confirm()` calls** (campaign cancel, flow discard and publish, integration disconnect, AI document delete, API key revoke, rules delete ×2, subscription cancel, channel disconnect) |

Not used: `Avatar` is used in one file, `Separator` in one. `packages/ui` (`@wacrm/ui`) is an empty stub exporting a constant and is imported nowhere in `apps/web` although it is a dependency.

## 5. Color and tokens

- `globals.css` defines the shadcn variable set (background, card, primary, muted, accent, destructive, sidebar). Pure-neutral grays (chroma 0) and a green primary. There are no success, warning, info, surface-raised, border-strong or WhatsApp tokens.
- **72 uses of hard-coded Tailwind palette classes** (`bg-emerald-500`, `text-amber-700`, `text-sky-500` and so on) in 14 files, because there are no semantic tokens: connection dot, tick colors, window states, all five banners (`trial`, `low-balance`, `reconnect`, `verify-email`, `impersonation`), call bar, phone-number cards, flow step nodes, wallet, composer, details panel.
- Hex literals: `#64748b` as a default label/tag color in two settings pages; two chart blues and oranges in `volume-chart.tsx` and `hour-chart.tsx` (validated, intentional); WhatsApp wallpaper and header colors in `template-preview.tsx` (intentional, but not tokens).
- Message bubbles: `message-bubble.tsx` mixes the primary tint with palette classes; notes use their own classes. In the dark screenshot the outgoing bubble is a saturated green block that outweighs the customer's message.
- No border-strong: input borders use the same hairline as dividers (`--input` 92% light), so control boundaries are about 1.3 : 1 against the page (WCAG asks for 3 : 1 for UI boundaries). Visible in every form screenshot.

## 6. Typography and language support

- **No font is loaded** (`next/font` appears nowhere). The UI renders in the OS default stack, so it looks different on Windows, macOS and Android, and Indic and Arabic text falls to whatever the OS provides.
- No `dir="auto"` anywhere (0 matches), so Arabic messages align left and punctuation flips.
- No tabular numerals: money and counts use the default proportional digits, so columns of amounts do not align.
- Sizes are ad hoc (`text-xs`, `text-sm`, `text-[10px]` and `uppercase tracking-wide` for small tags such as "Window closed" and the conversation-list channel tag).

## 6b. Dates, numbers, money

- About 80 raw `toLocaleString`, `toLocaleDateString`, `toLocaleTimeString` calls (69 + 9 + 3 + 1), no shared formatter. The contacts table shows `11/12/2026`, `6:56 PM` and `Yesterday` in one column; the dashboard says "Days shown in UTC" for an org in Asia/Kolkata when no data exists, then "Asia/Kolkata" once data loads, which is a flash of the wrong zone.
- Money: `formatMoney` is used in 11 files (correct). The wallet price table shows raw country codes ("IN", "Other countries") and the "Alert below (INR)" field shows "Off" as placeholder.

## 7. Patterns: duplicates and one-offs

| Pattern                   | State today                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Section container         | `Card` in 43 files; nearly every settings section is a rounded card with shadow, often inside a page that is itself padded like a card. Reads as boxes inside boxes (see `settings_automation.png`, `settings_ai.png`).                                                                                                                                                                                                         |
| Data table                | `ui/table` in 20 files, each configuring columns, empty and loading states by hand. No sortable headers, no column visibility, no density, no shared bulk bar. Contacts has its own virtualized table; the inbox list its own virtualizer. Templates and flows lists are **not tables** at all but stacked bordered rows with a text "Delete" button, and omit what a table would show (last sync, quality, trigger, last run). |
| Status mapping            | Four separate mappings: `campaign-status.tsx`, `template-status.tsx`, `flow-state.tsx`, `consent-badge.tsx`, each choosing among four `Badge` variants. Statuses are all-caps text in some places (templates: `PENDING`, `APPROVED`), sentence case in others, so "paused" (secondary), "completed" (outline) and "cancelled" (outline) are indistinguishable. Delivery, run and connection statuses have none.                 |
| Empty states              | Plain sentence in muted text (24 distinct "No ... yet." strings), no icon and no action in most; there is no filtered-versus-first-use distinction.                                                                                                                                                                                                                                                                             |
| Error states              | Inline `text-destructive` sentences ("Could not load billing"); `isError` is read in only 11 files; 28 pages show an error somewhere. No retry action, no mapping from API error codes to text.                                                                                                                                                                                                                                 |
| Loading                   | `Skeleton` is used in 39 files, but 8 pages have none (`campaigns/new`, `contacts`, `inbox`, `settings/ai`, `settings/contacts`, `settings/inbox`, `templates/new`, plus `settings` redirect), which load content-first or flash empty states.                                                                                                                                                                                  |
| Plan gating               | `PLAN_FEATURE_UNAVAILABLE` is handled in exactly two pages (`reports`, `dashboard/ads`); everywhere else a plan-locked 402 surfaces as an error string. No upgrade prompt exists.                                                                                                                                                                                                                                               |
| No-permission             | None. A user without a permission gets a hidden nav item, but a direct URL shows whatever the API returns (403 text or blank).                                                                                                                                                                                                                                                                                                  |
| Forms                     | `FormField` (label, input, error) is the one shared helper. No `FormSection`, no sticky save, no unsaved-changes guard. Settings pages each have their own Save button placement and inconsistent disabled states (pale green "Save" in the wallet screenshot).                                                                                                                                                                 |
| Secrets                   | `shown-once.tsx` exists in `components/settings`, used by API keys and webhooks. No copy field component; copy buttons are one-off.                                                                                                                                                                                                                                                                                             |
| Time and currency display | See 6b.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Wizards                   | New campaign is a two-card single page; there is no stepper.                                                                                                                                                                                                                                                                                                                                                                    |

## 8. Screens, one at a time (from the screenshots)

- **Login/auth:** a 384 px card with a heavy shadow on a near-white page; the focused email field has a double green ring. Nothing tells the user what the product is. Mobile is fine because it is a single column.
- **Dashboard:** four metric cards (large number, subtitle) then the chart card; no wallet, campaigns or needs-attention items. Date range control is right-aligned; a link "Ad attribution" sits under the title.
- **Inbox:** the best screen. Three panes already exist. Gaps: no search, no label filter, no avatars; two rows of segmented controls (All/Mine/Unassigned and Open/Closed) take 100 px; "Live" dot at 11 px; the window state is a faint line of grey text ("Window closes in 15h 0m") that a locked composer relies on; internal notes use a lock icon in the composer tab but the thread's note style could not be confirmed in the seeded data (no notes); read ticks are `sky-500`; send button is a pale green icon that looks disabled; details panel shows Assigned/Status/Labels only, no consent history, fields, notes or campaigns.
- **Contacts:** a solid table with virtualization. Consent pills are saturated solid green and red (the loudest elements on the page); tags are outlined pills with colored dots (good); no sort, no column control; bulk actions exist in code (selection state and a confirm step) but are not shown in the screenshot because nothing is selected; "Export all" is a bare text button.
- **Templates:** rows, not a table; uppercase status; "Delete" as a naked text button on every row (it does open a confirm dialog, hand-built in the page; other pages use `window.confirm` for the same job).
- **Wallet:** three balance cards, then two columns of cards; price table shows raw "IN". The ledger (a table of movements) is below the first screen.
- **Settings (all):** flat nav; each page a vertical stack of shadowed cards with native checkboxes where a switch is expected; no sticky save.
- **Campaign wizard:** two cards and a pale disabled "Save and review"; no step indicator, no cost preview until after saving.
- **Dark theme:** works and has no contrast failures I could see, but is pure neutral black with a vivid green; the outgoing bubble is a saturated green block, borders are 10% white hairlines, and everything sits on one level, so panels have no hierarchy.

## 9. Mobile (390 px)

Checked on `light-mobile/inbox_open.png` and `contacts.png`: the top bar has only the org switcher, bell and avatar. The contacts table is wider than the screen and shows Name and Number only; Consent and Tags sit off-screen inside the table's own scroll area with no hint that it scrolls. Page padding stays at 24 px. The thread header has back and call buttons only, so assignment, status and labels cannot be changed on a phone.

Because the sidebar is hidden and there is no replacement, every screenshot at 390 px shows content with no way to navigate. See `docs/ui/screens/ui0-before/*-mobile/`. The inbox does collapse to list then thread (the one responsive pattern), but the details panel is `hidden xl:block` and unreachable on anything below 1280 px, including laptops.

## 10. Things that are good and should be kept

- Server/client split and data fetching, `useCan` gating and the permission map.
- Virtualized inbox list and contacts table, cursor pagination, realtime provider, `upsertMessage`.
- The hand-written SVG chart with an accessible "View as table" toggle (dark chart is legible).
- Skeletons in 39 files, `aria-live` in 14 places, `sr-only` text for unread counts and tick labels, `aria-current` on nav.
- The flow builder's side-panel editing and simulator (restyle only).
- The CSP and per-request nonce. `font-src` is `'self' data:`, which `next/font` (self-hosted at build time) satisfies, so no CSP change is expected for fonts; confirm in UI-1.

## 11. What this means for the plan

1. The highest-value work is **structure**: grouped navigation and mobile navigation, four page layouts, `PageHeader`, `DataTable`, `FormSection`. These remove most of the visible inconsistency without touching behavior.
2. Tokens: add the semantic, border-strong and WhatsApp tokens and delete the 72 hard-coded palette classes.
3. Add the missing primitives (checkbox, switch, textarea, sheet, popover, tooltip, command) and `ConfirmDialog` to replace 10 `window.confirm` calls.
4. Load fonts and add `dir="auto"` before anything else that renders messages.
5. Centralize status, error-code and date formatting.
6. Console pages (`/partner`, `/admin`) need their own mention in the phase plan.

## 12. Harness and baseline

- `playwright.ui.config.ts` + `e2e/ui/screens.spec.ts`; run `UI_PHASE=<name> pnpm ui:screens` (optionally `-g "light desktop"` for one of the four combinations) against a running stack. It logs in as `owner@demo.test`, visits every static route in light and dark at 1440x900 and 390x844, follows the first row of each list for detail screens, and opens the first inbox conversation. Output goes to `docs/ui/screens/<phase>/<theme>-<size>/`. It is not part of `pnpm test:e2e`.
- Run it against `next start` of a production build: on this machine `next dev` compiles a route in up to several minutes, and navigations abort while it does. The harness retries aborted navigations and retries login until hydration completes (a click before hydration does nothing). A full run takes about 6 minutes per theme-size combination.
- Data: `pnpm db:demo` first (the seed alone leaves the workspace empty, so most screens cannot be judged). That script already exists and refuses production.
- Bundle baseline: `docs/ui/bundle-before.md` (Next 16's build output lists routes but no sizes, so the baseline is the total size of `.next/static/chunks`: 2,876 KB before any change, plus the route list).
