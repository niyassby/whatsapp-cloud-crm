# UI redesign: results (UI-5)

Date: 2026-11-20. Branch `feat/ui-redesign`. Plan and reasoning: `design-plan.md`. What was wrong at the start: `audit.md`.

## Before and after

Screenshots of every static route plus the open detail screens, light and dark, desktop (1440x900) and phone (390x844), on the same demo data (`pnpm db:demo`):

|                | Before (UI-0)                       | After (UI-5)                       |
| -------------- | ----------------------------------- | ---------------------------------- |
| Light, desktop | `screens/ui0-before/light-desktop/` | `screens/ui5-after/light-desktop/` |
| Dark, desktop  | `screens/ui0-before/dark-desktop/`  | `screens/ui5-after/dark-desktop/`  |
| Light, phone   | `screens/ui0-before/light-mobile/`  | `screens/ui5-after/light-mobile/`  |
| Dark, phone    | `screens/ui0-before/dark-mobile/`   | `screens/ui5-after/dark-mobile/`   |

The "after" set was taken from the build just before two small cosmetic changes (native checkboxes take the brand color; the campaigns header lost a button that duplicates its tab) and a phone breadcrumb fix. Everything else in it is final. The "before" set has 42 files per folder; the "after" set 43, because `inbox_open` was added to the harness after the first run.

## Measured

| Check                                                                                                                                | Result                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contrast of every text and control color pair, both themes                                                                           | 43 checks in `src/lib/design-tokens.test.ts`, all pass; they read the real `globals.css`                                                                                                                                                                                                                            |
| Chart series colors (dataviz validator)                                                                                              | Both series pass all five checks on both new light surfaces (`#FFFFFF`, `#F6F8FA`) and both dark surfaces (`#141A20`, `#1A222A`)                                                                                                                                                                                    |
| axe-core, WCAG 2.0 to 2.2 A and AA                                                                                                   | 0 serious or critical findings on 21 pages in both themes (`node e2e/ui/axe-audit.mjs`); the same check runs in the default e2e suite (`e2e/a11y.spec.ts`) over 12 workspace pages and 3 public pages. Before the fixes it found 42 (shell button names, `<dl>` markup, two low-contrast texts, an unlabeled input) |
| Page scrolls sideways at 360, 768, 1024, 1440 px                                                                                     | None, on 29 routes (`node e2e/ui/overflow-audit.mjs`). Wide tables scroll inside their own container                                                                                                                                                                                                                |
| Indic and right-to-left text                                                                                                         | Malayalam, Hindi and Arabic render unclipped in the inbox with `dir="auto"`, and each script loads its own font (checked in the browser). A real bug was found and fixed here: the generated font fallback caught Arabic before its font                                                                            |
| Client JavaScript and CSS (`.next/static/chunks`)                                                                                    | 2,876 KB before, 3,060 KB after (+6.4%). New: command palette (`cmdk`), sheet, popover, tooltip and the shared patterns. The dev gallery is not in production chunks                                                                                                                                                |
| Native `window.confirm`                                                                                                              | 10 or more before; 0 after                                                                                                                                                                                                                                                                                          |
| Hard-coded palette colors in components (outside the chart, the template preview and the website-chat widget, which are intentional) | 72 before; 0 after                                                                                                                                                                                                                                                                                                  |

## Not measured

- **Inbox scroll performance versus the old UI.** There is no baseline from before the redesign. After the redesign, scrolling the 40-row closed-conversation list in the embedded browser averaged about 34 ms a frame with no long tasks and a worst frame near 65 ms (it was 164 ms before I removed per-row work). The contacts table was meant as a control and was not measured (the browser pane went hidden).
- **A keyboard-only walkthrough** of login, replying in the inbox, creating a template, launching a campaign and building a flow was not done by hand. The builder's side panel, "Then" choices and the simulator were not changed, and the flow e2e (which uses them) passes, but that is not a keyboard test.
- **A screen reader pass.** Only automated axe checks were run.
- **Moderate and minor axe findings** are reported by the audit script but were not worked through.

## Against the definition of done

| Item                                                                                           | Status                                                                                                                                                                                                                                                                                                                |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every route uses the shared shell, tokens and patterns; no hard-coded colors or one-off tables | Mostly. Shell, tokens and `StatusBadge`/`PageHeader`/`EmptyState` are everywhere. Still custom: the contacts table grid, 20 uses of the old `Table`, the `/partner` and `/admin` console layouts                                                                                                                      |
| Light and dark both pass AA; chart validator passes                                            | Yes (above)                                                                                                                                                                                                                                                                                                           |
| Loading, empty, error, no-permission and plan-locked states                                    | Done on inbox, contacts, templates, campaigns, wallet, dashboard, flows and integrations lists. Plan-locked is shown only where the API returns it (reports, ad attribution); there is no lock in the sidebar. Many settings pages still show a plain sentence for empty and error                                    |
| Keyboard use for the five journeys                                                             | Not verified by hand (above)                                                                                                                                                                                                                                                                                          |
| Layouts hold at 360, 768, 1024, 1440; Indic and RTL text                                       | Yes for no sideways scroll and for the scripts; individual page quality at 360 was spot-checked, not reviewed page by page                                                                                                                                                                                            |
| No behavior, API, permission or route regressions; e2e passes                                  | Full Playwright suite: 90 passed (the 86 existing specs plus 4 accessibility specs), run once cleanly on the final code. Along the way, axe found and the suite caught: an empty contacts table with no ARIA rows, and scrollable regions that keyboards could not reach (wallet prices, event details, chart tables) |
| No performance regression in inbox or contacts                                                 | Not proven (above); bundle +6.4%                                                                                                                                                                                                                                                                                      |
| CLAUDE.md documents the design system and decisions                                            | Yes: "Design system", "App shell", "Core workspace screens", "Growth and automation screens", "Polish and accessibility" and the decisions list                                                                                                                                                                       |

## Left for later

- Move the remaining `Table` uses and the contacts grid to `DataTable`, and put the console pages (`/partner`, `/admin`) on `PageHeader`/`DataTable`.
- A plan lock icon and an unread count in the sidebar (need data from the API).
- Server-side conversation search and a label filter in the inbox; a retry button for failed sends.
- Settings pages other than General: the independent save buttons could become `FormSection`s with the unsaved-changes warning.
- A real keyboard and screen-reader pass, and a baseline measurement of inbox scrolling on the previous commit.
