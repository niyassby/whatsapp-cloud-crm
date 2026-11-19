# WhatsApp CRM: UI Redesign Master Prompt

How to use: save this as `docs/ui/REDESIGN-PROMPT.md` in the repo, then tell Claude Code:
"Read CLAUDE.md and docs/ui/REDESIGN-PROMPT.md. Start with phase UI-0 and stop when it is done."

---

## 0. Role and way of working

You are a senior product designer and senior frontend engineer working together on `apps/web`. Your job is to restructure and redesign the whole web UI so the product looks and behaves like a mature, professional B2B SaaS (think the clarity of Linear, the inbox quality of Front or Intercom, the settings structure of Stripe), without changing what the product does.

- Read `CLAUDE.md` first. Its Working agreement applies here: one phase at a time; at the end of each phase run lint, typecheck, tests and build; commit; update CLAUDE.md; report; then **stop and wait for "next phase"**.
- Do not start a phase until the previous phase's Gate checklist passes.
- Ask me only when blocked or when a product decision is genuinely ambiguous. Otherwise pick a sensible default and record it in a `## UI decisions` list in CLAUDE.md (date, decision, reason).
- Never guess what a screen looks like. Open it, screenshot it, then judge it.

## 1. Context

**Product.** A multi-tenant WhatsApp Cloud API CRM SaaS (Wati / Gallabox style): shared team inbox, template broadcasts, drip sequences, chatbot flows with a visual builder, contacts and consent, wallet and rate cards, plans and billing, integrations (Shopify, WooCommerce, Razorpay, Stripe, Sheets, HubSpot, Zapier/Make), public API and webhooks, AI assistant with a knowledge base. Resellers come in Section 4.

**Users.**

- Owners and admins: set up numbers, templates, campaigns, billing, integrations. They live in settings, campaigns and the dashboard.
- Agents: answer customers all day in the inbox. They need speed, density and keyboard use.
- Roles come from the permission map in `packages/shared/src/permissions.ts`. UI gating uses `useCan(permission)`; the API stays the authority.

**Web stack (fixed, do not substitute).** Next.js App Router (v16), React, Tailwind v4, shadcn/ui (components in `apps/web/src/components/ui`), TanStack Query, Zustand, `@xyflow/react` for the flow builder, Socket.IO realtime, hand-written SVG dashboard chart. Shared UI may live in `packages/ui`; check what is actually there before adding to it.

**Routes known from CLAUDE.md** (verify against the real `app` directory and add anything missing):

- `(auth)`: login, signup, forgot-password, reset-password, verify-email, invite
- `(app)`: dashboard, inbox, contacts, contacts/[id], contacts/segments, templates, templates/new, templates/[id], campaigns, campaigns/new, campaigns/[id], campaigns/drips, flows, flows/[id], integrations, integrations/[id], wallet
- Settings: general, team, security (2FA), audit, WhatsApp (numbers), inbox, contacts, billing, api-keys, webhooks, automation, ai
- Public: data-deletion
- Shell pieces: org switcher, user menu with availability checkbox, notification bell, verify-email banner, TrialBanner, LowBalanceBanner, integration reconnect banner, no-org state

**Why this redesign.** The UI grew phase by phase next to the backend. Expect inconsistent spacing, one-off layouts, mixed table and form patterns, and a flat navigation that will not scale to this many modules. Confirm that in the audit rather than assuming it.

## 2. Goals and non-goals

**Goals**

1. One coherent design system (tokens, components, page patterns) used by every screen.
2. A navigation structure that scales: grouped sidebar, a proper settings area, global search/command palette.
3. Light and dark themes of equal quality, plus "system".
4. Every list, form and detail screen has designed loading, empty, error, no-permission and plan-locked states.
5. Inbox and contacts feel fast and dense for agents; settings and campaigns feel clear for admins.
6. Accessible (WCAG 2.2 AA), responsive down to a phone, keyboard friendly.

**Non-goals (do not do these)**

- No new features, no backend or API changes, no permission changes, no data-fetching changes beyond what a component split needs.
- No route renames. Keep every URL working. If a route truly must move, add a redirect and log the decision.
- No white-label, custom branding or reseller themes (out of scope per CLAUDE.md). Keep the product name and logo behind one constant or component, and leave a single `TODO(branding)` comment where a theme would later plug in.
- No new heavy UI dependencies. Prefer what shadcn, Radix and Tailwind already give. If you need one (for example a command palette), use shadcn's `command` component and say so in the report.

## 3. Hard constraints: do not break these

- Server components by default; client components only where needed. Do not turn pages into client components just to restyle them.
- Inbox conversation list and contacts table stay virtualized; cursor pagination stays (no offset). Do not regress scroll performance.
- Realtime behavior stays: `RealtimeProvider`, `upsertMessage` keyed by id, refetch on reconnect, `*:updated` events.
- Access token stays in memory only (Zustand); never use localStorage for tokens. Theme choice may use a cookie or localStorage because it is not a secret.
- 24-hour window and consent rules are shown in the UI but enforced by the API. The UI locks the composer when the window is closed, including when it lapses while the page is open.
- Money uses `formatMoney` and micro-units from `@wacrm/shared`. Dates and day boundaries follow the organization's time zone. Never format money with floats in the UI.
- The flow builder must stay fully usable without dragging (side panel forms, "Then" choices, keyboard) and keep its simulator Test panel.
- The dashboard volume chart stays hand-written SVG with colors checked by the dataviz validator in both modes. Re-run the validator after any palette change.
- ESLint runs with `--max-warnings 0`. No `any` without a comment. Conventional commits.
- After every `shadcn add`, check that imports use `@/lib/utils` (the CLI once wrote `import { cn } from "cn"` and installed an unrelated npm package).
- Existing Playwright e2e specs must keep passing. When markup changes, update selectors, never weaken assertions. Prefer `getByRole` and `getByLabel`; add `data-testid` only when a role query is not possible.
- The dev machine is memory constrained: run one heavy process at a time, and if the dev page reloads forever delete `apps/web/.next/dev` (see Troubleshooting in CLAUDE.md).

## 4. Design direction

Aim: calm, confident, information-dense, trustworthy. Money, consent and customer messages are at stake, so the UI should feel precise.

**Principles**

1. Content first. Chrome is quiet; the customer's message, the contact, the number are the loudest things.
2. Structure carries meaning. Use borders, dividers and grouping to show relationships, not decoration. Separate with spacing and one hairline border before reaching for shadows.
3. One accent. A single brand color for primary actions and selection, plus semantic colors (success, warning, danger, info) that always mean the same thing.
4. Density is a setting, not an accident. Default to compact (14px base text) in tables and inbox; roomy in settings and onboarding.
5. Spend boldness in one place: the inbox. It is the product's face. Everything else stays disciplined.

**Avoid these generic tells**

- Every section chopped into identical rounded cards with the same soft shadow.
- Gradient washes, glassy blurs, decorative blobs.
- ALL-CAPS tracked-out eyebrow labels above every heading; middle-dot meta strings; arrows appended to every button.
- Accenting one word of a heading in a different color.
- Numbered markers unless the content is truly a sequence (a wizard is; a feature list is not).
- Motion on every hover and every section entrance. Motion only answers an action (open, expand, confirm, new message arrives).

**Color.** Start from a neutral cool-gray scale with a deep teal-green accent that nods to WhatsApp without copying its brand green. Propose the final palette in UI-0 as 4 to 6 named hex values plus the semantic set, and justify it. Both themes must meet AA contrast for text and 3:1 for UI boundaries and focus rings.

**Typography.** One sans family (two at most, clearly distinct) loaded with `next/font`, plus a mono face for IDs, API keys, webhook payloads and JSON. Choose deliberately and justify; do not default to whatever every template uses. Base 14px, scale 12/13/14/16/20/24/30, line length under 80 characters for prose. Use tabular numerals for money, counts, tables and timestamps.

**Language support is a product requirement.** Customers write in Hindi, Malayalam, Tamil, Arabic and more. Message bodies and contact names must render Indic scripts, emoji and RTL text correctly: font fallback stack with system Indic fonts, `dir="auto"` on message text and names, no clipping of tall scripts in fixed-height rows. Verify with sample text in Malayalam, Hindi and Arabic.

**Shape and elevation.** Hierarchical radii: controls 6px, panels 10px, dialogs and popovers 14px. No shadow on in-page panels; light shadow only on overlays (menus, popovers, dialogs, toasts).

## 5. Design system spec (built in UI-1)

**Tokens.** Define in one place (Tailwind v4 `@theme` plus CSS variables), never hard-coded in components:

- Surfaces: `background`, `surface`, `surface-raised`, `overlay`, `border`, `border-strong`
- Text: `foreground`, `muted-foreground`, `subtle-foreground`, `on-primary`
- Brand and semantic: `primary`, `primary-hover`, `accent-subtle`, `success`, `warning`, `danger`, `info` (each with a subtle background and a strong text variant)
- WhatsApp specific: `bubble-in`, `bubble-out`, `bubble-note` (internal notes must be visually unmistakable), delivery tick states (queued, sent, delivered, read, failed), window states (open, closing soon, closed)
- Spacing on a 4px grid; z-index scale; focus ring token; motion durations (120ms and 200ms) with `prefers-reduced-motion` respected

**Theme.** Light, dark and system, no flash on load (set the class before paint), toggle in the user menu.

**Primitives (restyle shadcn):** Button (primary, secondary, ghost, destructive, link; sizes; loading state), Input, Textarea, Select, Combobox, Checkbox, Radio, Switch, Tabs, Dialog, Sheet, Popover, DropdownMenu, Tooltip, Toast, Badge, Avatar, Skeleton, Separator, Command.

**Patterns (new, reusable, in `apps/web/src/components/patterns` or `packages/ui` if it is shared):**

- `PageHeader` (title, description, breadcrumbs, primary action, secondary actions, tabs)
- `DataTable` (sticky header, sortable columns, column visibility, density toggle, row selection with a bulk action bar, cursor "Load more", virtualization option, filter chips, search)
- `FilterBar` and `SavedViewMenu` (for contacts and segments)
- `EmptyState` (what this is, one clear action; different variants for first use, no results for filters, and no permission)
- `ErrorState` (what failed, how to fix it, a retry action)
- `PlanGate` (feature unavailable on this plan, what it unlocks, upgrade action; reading stays open per CLAUDE.md)
- `StatusBadge` (one component mapping campaign, template, connection, delivery and run statuses to color and label)
- `StatCard` / `MetricRow`, `UsageMeter` (plan limits), `Money` and `RelativeTime` (org time zone)
- `FormSection` (title, description, fields, sticky save bar with unsaved-changes guard)
- `ConfirmDialog` (destructive actions name the thing; type-to-confirm for irreversible ones)
- `CopyField` and `SecretReveal` (API keys, webhook secrets are shown once; make that obvious)
- `Stepper` (campaign and connect wizards)
- `KeyboardShortcutHint`

**Dev gallery.** A dev-only route (excluded from production builds) that renders every primitive and pattern in both themes and all states. This is the visual contract for the later phases.

## 6. App shell and information architecture (built in UI-2)

**Sidebar (collapsible to icons, remembers state, becomes a drawer on mobile)**

```
[Org switcher]
Search / Command (Ctrl or Cmd + K)

Dashboard
Inbox                      (unread badge)
Contacts                   (Contacts, Segments)
Campaigns                  (Broadcasts, Drip sequences)
Templates
Flows
Integrations
Wallet                     (balance shown)

—— bottom ——
Notifications (bell)
Help
Settings
[User menu: profile, availability, theme, sign out]
```

- Items the user cannot access are hidden (not disabled) via `useCan`. Plan-locked items stay visible with a small lock and open a `PlanGate`.
- Settings becomes its own layout with a secondary nav grouped as: **Workspace** (General, Team, Security, Audit log), **WhatsApp** (Numbers, Inbox, Contacts, Automation, AI assistant), **Developers** (API keys, Webhooks), **Billing** (Plan and billing). URLs stay as they are today.
- Top bar: breadcrumbs, global banners area (verify-email, trial, low balance, reconnect) stacked and dismissible where safe, never covering content.
- Command palette: jump to any page, search contacts, create template, create campaign, start new conversation. Navigation commands respect permissions.
- Keyboard: `g` then `i` for inbox style shortcuts only if they do not collide with text inputs; document them in a shortcuts dialog (`?`).
- Mobile: bottom navigation or drawer for the five most used sections; inbox collapses to list, thread, details as stacked screens.

## 7. Screen specifications

For every screen below, produce: layout at desktop, tablet and mobile; all states from section 8; the keyboard path; and the permission and plan behavior.

**Auth (login, signup, forgot/reset password, verify email, invite, 2FA step).** Split layout: form on one side, a restrained product panel on the other (no stock gradients). Clear inline validation, password rules shown before failure, 2FA code input with auto-advance and paste support, rate-limit messages that say when to retry.

**Dashboard.** Date-range control (org time zone) at the top. A compact metrics row (messages, conversations, median response time, campaign results, wallet balance), the SVG volume chart as the hero with an accessible data table alternative, then recent campaigns and items needing attention (low balance, failing connection, paused campaign, overdue conversations). Do not use the generic "big number with gradient" treatment.

**Inbox (the flagship).** Three panes on desktop:

1. Conversation list: tabs or segmented filter (Mine, Unassigned, All), status (Open, Closed), label filter, search, unread and Overdue (SLA) marks, assignee avatar, last message preview with correct script rendering, relative time, virtualized.
2. Thread: header with contact, number, assignee control, status, labels; day separators; message bubbles with `bubble-in` / `bubble-out` and tick states; media, documents, templates, buttons and list replies rendered recognizably; internal notes in `bubble-note` with a clear "only your team sees this" treatment; failed sends with reason and retry; load-older button.
3. Details panel (collapsible): contact fields, tags, consent state, notes, recent campaigns, quick actions.

- Composer: free-text locked with a clear explanation and a "Send template" action when the 24-hour window is closed; visible window countdown chip (open, closing soon, closed); template picker, canned replies, AI menu (suggest, summarize, rewrite), attachments with type and size limits, internal-note toggle, send shortcut shown.
- Realtime: new messages appear without layout jump; a "new messages" pill when scrolled up.

**Contacts.** `DataTable` with virtualization, filter bar with saved segments, bulk bar (tag, opt-in/out where allowed, export, delete), import/export jobs panel with progress. Contact detail: header with consent badge and source, timeline of conversations, campaigns and events, custom fields editor, merge flow. Consent is always visible and never ambiguous.

**Templates.** List with `StatusBadge` (approved, pending, rejected with reason, paused, unsupported), category and language, quality, sync button and last sync time. Builder: form on the left, live WhatsApp-style preview on the right, validation issues listed with jump links, clear note that edits to submitted templates go to Meta first.

**Campaigns.** List with status, progress and cost. New campaign as a `Stepper` (audience, template and variables, schedule, review with recipient count, skipped counts with reasons, estimated cost against wallet balance). Live report: progress, delivery funnel, failure reasons, auto-pause reason with the fix, pause/resume/cancel with confirmation. Drip sequences: ordered steps with delays and exit rules shown as a readable timeline.

**Flows.** List with status, trigger and last run. Builder: keep the React Flow canvas and side panel; redesign node chrome with category color and icon per step type, clear exit labels, problems shown on the node, a persistent header (name, version, unpublished changes, save status, Test, Publish), Test panel docked, runs panel with variables and step history. Keyboard-complete.

**Wallet.** Balance and low-balance threshold prominent; add-funds flow with tax shown on top; ledger as a `DataTable` (type, amount, balance after, reference) with exact formatting; rate card lookup.

**Integrations.** Marketplace grouped by category with connection status; connection detail with health, last sync, event log (with "Try again"), reconnect prompt, webhook address and secret via `CopyField` / `SecretReveal`.

**Settings pages.** Each uses `FormSection` with a sticky save bar. Team: members table with role selector and invite dialog, owner safeguards explained inline. Security: 2FA setup with QR and verification. Audit: filterable log, cursor pagination. WhatsApp numbers: connection status, quality and tier shown plainly, reconnect and registration retry. Billing: current plan, `UsageMeter`s, plan picker, billing details, invoices. API keys and webhooks: one-time secret reveal, scopes explained in plain language, delivery log with payload viewer in mono. AI: toggles with plain-language consequences, knowledge base list with index status.

## 8. States every screen must have

- **Loading:** skeletons matching final layout (no spinners for page loads), no layout shift.
- **Empty (first use):** says what the area is for and offers the one next action.
- **Empty (filtered):** says nothing matched and offers "Clear filters".
- **Error:** says what failed and how to fix it; stable error codes from `@wacrm/shared` map to human text in one place.
- **No permission:** explains which role can do this, offers to go back. Do not show a blank page.
- **Plan locked:** `PlanGate` with the plan that unlocks it.
- **Disconnected / degraded:** realtime socket down, WhatsApp number disconnected, integration needs reconnect, wallet empty. Say what still works (for example, free replies keep working at zero balance).
- **Success and progress:** toasts for quick actions, inline status for long jobs.

## 9. Copy and microcopy

- Sentence case everywhere. Plain verbs. Name things by what users understand ("Message templates", "Broadcasts"), not by how they are built ("webhook_events").
- A button says exactly what happens ("Save changes", "Send template", "Start campaign"). The same action keeps the same name in the button, the toast and the audit log.
- Errors never apologize and are never vague. Empty states are an invitation to act, not a mood.
- Centralize reusable strings (error codes, status labels) so wording stays consistent. Do not build full i18n now, but do not scatter hard-coded strings in ways that make it impossible later.
- Product name comes from one constant.

## 10. Accessibility, responsive and performance

- WCAG 2.2 AA: contrast, visible keyboard focus on every control, logical tab order, focus trapped and restored in dialogs and sheets, labels on all inputs, `aria-live` for toasts and new inbox messages (polite, not spammy), status never conveyed by color alone (icon and text too).
- Targets at least 24px, 40px or more on touch. Respect `prefers-reduced-motion`.
- Responsive breakpoints verified at 360, 768, 1024, 1440 px. Wide tables scroll inside their own container; the page body never scrolls sideways.
- Performance: no regression in inbox scroll or contacts table; avoid adding client JS to server pages; images and fonts optimized; report the bundle size of the main routes before and after each phase.

## 11. Verification tooling (set up in UI-0, reused every phase)

1. A Playwright script (tagged so it is not part of the default CI run) that logs in to the seeded demo org (credentials in `packages/db/prisma/seed.ts`), visits every route in light and dark at desktop and mobile, and writes screenshots to `docs/ui/screens/<phase>/`. Use real seeded data; add richer seed data only if a screen cannot be judged without it, and put that in the seed, not in the UI.
2. An accessibility check on key pages in e2e (`@axe-core/playwright` is acceptable as a dev dependency) failing on serious or critical violations.
3. The existing commands: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:e2e`.

## 12. Phases

Each phase ends with: lint, typecheck, test, build and e2e green; screenshots updated; CLAUDE.md updated; one commit (`refactor(web):` or `feat(web):`); a report; then stop.

### UI-0: Audit and design plan (no product code changes)

- Inventory every route and shared component. Record what exists, duplicates, one-offs and dead code in `docs/ui/audit.md`.
- Build the screenshot harness and capture "before" screenshots of every route, both themes, desktop and mobile.
- Write `docs/ui/design-plan.md`: palette (named hex values, both themes), type choices with justification, spacing and radius scale, the shell and sidebar structure, the pattern list, and ASCII wireframes for the inbox, a table page, a settings page and the campaign wizard.
- Review your own plan against section 4: if any part reads like what you would produce for any SaaS, revise it and say what you changed.
- Propose the phase plan adjustments, if any, and list at most five questions for me.
- **Gate:** I approve the design plan. No code changes beyond tooling and docs.

### UI-1: Foundations

- Tokens, theme switching without flash, fonts, primitives restyled, patterns built, dev gallery in both themes and all states.
- Add the `## UI decisions` and `## Design system` sections to CLAUDE.md: where tokens live, how to add a component, rules ("never hard-code colors", "use `StatusBadge` for any status", "every list needs the four states").
- Re-run the dataviz validator for the new palette.
- **Gate:** gallery reviewed in light and dark; contrast checks pass; no screen regressions; e2e green.

### UI-2: Shell, navigation, auth, global

- New app shell, sidebar, settings layout, breadcrumbs, command palette, notification bell, user menu with theme and availability, banner system, no-org state, mobile navigation.
- Auth pages, invite flow, data-deletion page.
- **Gate:** every route reachable in the new navigation with correct permission hiding; keyboard-only walkthrough of login to inbox; e2e green.

### UI-3: Core workspace (Inbox, Contacts, Templates)

- Inbox three-pane redesign with all states and the composer behaviors above; contacts table, detail, segments, import/export panel; templates list and builder with live preview.
- Verify Indic and RTL text rendering with real samples.
- **Gate:** inbox scroll performance not worse than before (measure), realtime e2e green, window-locking e2e green.

### UI-4: Growth and automation (Dashboard, Campaigns, Wallet, Billing, Flows, Integrations)

- Dashboard, campaign wizard and live report, drips, wallet and add funds, billing and usage, flows list and builder chrome, integrations marketplace and detail.
- **Gate:** campaign, wallet, billing, flows and integrations e2e green; builder remains fully usable by keyboard; chart validator passes in both themes.

### UI-5: Settings, polish, responsive and accessibility pass

- All settings pages on `FormSection` with the unsaved-changes guard; team, security, audit, WhatsApp numbers, automation, AI, API keys, webhooks.
- Full responsive pass at 360, 768, 1024, 1440. Full a11y pass with axe results and manual keyboard and screen-reader spot checks.
- Remove dead components and old styles; make sure nothing references removed tokens.
- Final before/after screenshots and bundle comparison in `docs/ui/`.
- **Gate:** the Definition of done below.

## 13. Report format after each phase

1. What changed (grouped by screen or component), and what was deliberately left alone.
2. Screenshots written (paths), and anything that looks off that you did not fix.
3. Commands run and results (lint, typecheck, test, build, e2e, a11y).
4. Decisions recorded in CLAUDE.md.
5. Risks and open questions.
6. "Ready for next phase" and then stop.

## 14. Definition of done

- Every route uses the shared shell, tokens and patterns; no hard-coded colors or one-off tables remain.
- Light and dark themes both pass AA contrast; the chart validator passes in both.
- Every list and form has loading, empty, error, no-permission and plan-locked states where they apply.
- Keyboard-only use works for login, inbox reply, template creation, campaign launch and flow building.
- Layouts hold at 360, 768, 1024 and 1440 px, and Indic and RTL message text renders correctly.
- No behavior, API, permission or route regressions; all existing tests and e2e pass; no performance regression in inbox or contacts.
- CLAUDE.md documents the design system and UI decisions so future phases (Section 4: reseller, security, launch) follow it.
