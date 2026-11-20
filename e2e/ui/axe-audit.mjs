/* global localStorage */
/**
 * Accessibility audit with axe-core over the main screens, light and dark.
 * Run against a running stack (same as pnpm ui:screens): node e2e/ui/axe-audit.mjs
 * Prints every serious or critical violation with its first few elements; exits 1 if any.
 * Env: UI_WEB_URL, UI_EMAIL, UI_PASSWORD, AXE_ROUTES (comma list), AXE_THEMES (light,dark).
 */
import { AxeBuilder } from '@axe-core/playwright';
import { chromium } from '@playwright/test';

const WEB = process.env.UI_WEB_URL ?? 'http://localhost:3000';
const EMAIL = process.env.UI_EMAIL ?? 'owner@demo.test';
const PASSWORD = process.env.UI_PASSWORD ?? 'demo-password-123';
const THEMES = (process.env.AXE_THEMES ?? 'light,dark').split(',');

const PUBLIC = ['/login', '/signup', '/forgot-password'];
const APP = (
  process.env.AXE_ROUTES ??
  [
    '/inbox',
    '/dashboard',
    '/contacts',
    '/templates',
    '/campaigns',
    '/flows',
    '/integrations',
    '/wallet',
    '/settings/general',
    '/settings/team',
    '/settings/security',
    '/settings/whatsapp',
    '/settings/automation',
    '/settings/ai',
    '/settings/api-keys',
    '/settings/webhooks',
    '/settings/billing',
    '/settings/audit',
  ].join(',')
).split(',');

const browser = await chromium.launch();
let failures = 0;

async function audit(page, route, theme) {
  await page.goto(`${WEB}${route}`, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(800);
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const bad = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  if (bad.length === 0) {
    console.log(`ok    ${theme.padEnd(5)} ${route}`);
    return;
  }
  failures += bad.length;
  console.log(`FAIL  ${theme.padEnd(5)} ${route}`);
  for (const v of bad) {
    console.log(`      [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length})`);
    for (const n of v.nodes.slice(0, 3)) {
      console.log(
        `        ${n.target.join(' ')}  ${(n.failureSummary ?? '').split('\n')[1] ?? ''}`,
      );
    }
  }
}

for (const theme of THEMES) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: theme,
  });
  await context.addInitScript((t) => localStorage.setItem('theme', t), theme);
  const page = await context.newPage();
  for (const route of PUBLIC) await audit(page, route, theme);

  await page.goto(`${WEB}/login`);
  await page.waitForLoadState('networkidle').catch(() => {});
  for (let attempt = 0; attempt < 4 && page.url().includes('/login'); attempt++) {
    await page.getByLabel('Email').fill(EMAIL);
    await page.getByLabel('Password').fill(PASSWORD);
    await page.getByRole('button', { name: /log in/i }).click();
    await page.waitForTimeout(3000);
  }
  for (const route of APP) await audit(page, route, theme);
  await context.close();
}

await browser.close();
console.log(
  failures === 0 ? '\nNo serious or critical violations.' : `\n${failures} violation(s).`,
);
process.exit(failures === 0 ? 0 : 1);
