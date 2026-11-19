import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

/**
 * Logs in to the seeded demo org (packages/db/prisma/seed.ts) and screenshots every static route
 * in light and dark, at desktop and mobile. Output: docs/ui/screens/<phase>/<theme>-<size>/<route>.png
 * Run: UI_PHASE=ui0-before pnpm ui:screens
 */
const PHASE = process.env.UI_PHASE ?? 'adhoc';
const EMAIL = process.env.UI_EMAIL ?? 'owner@demo.test';
const PASSWORD = process.env.UI_PASSWORD ?? 'demo-password-123';

const ROUTES = [
  '/dashboard',
  '/dashboard/ads',
  '/reports',
  '/inbox',
  '/contacts',
  '/contacts/segments',
  '/templates',
  '/templates/new',
  '/campaigns',
  '/campaigns/new',
  '/campaigns/drips',
  '/flows',
  '/integrations',
  '/wallet',
  '/settings/general',
  '/settings/team',
  '/settings/whatsapp',
  '/settings/channels',
  '/settings/whatsapp-tools',
  '/settings/inbox',
  '/settings/automation',
  '/settings/ai',
  '/settings/contacts',
  '/settings/billing',
  '/settings/api-keys',
  '/settings/webhooks',
  '/settings/security',
  '/settings/audit',
  '/settings/privacy',
  '/partner',
  '/admin',
];
const AUTH_ROUTES = [
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/invite',
  '/data-deletion',
];
const SIZES = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };

const slug = (r: string) =>
  r
    .replace(/^\//, '')
    .replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, 'ID')
    .replace(/\//g, '_') || 'root';

for (const theme of ['light', 'dark'] as const) {
  for (const [sizeName, viewport] of Object.entries(SIZES)) {
    test(`screens ${theme} ${sizeName}`, async ({ browser }) => {
      const dir = path.join('docs', 'ui', 'screens', PHASE, `${theme}-${sizeName}`);
      mkdirSync(dir, { recursive: true });
      const ctx = await browser.newContext({ viewport, colorScheme: theme });
      // next-themes reads this key; pins the theme regardless of the OS setting.
      await ctx.addInitScript((t) => localStorage.setItem('theme', t), theme);
      const page = await ctx.newPage();
      const shot = async (route: string) => {
        // The dev server aborts a navigation while it compiles the route; try again.
        for (let attempt = 0; ; attempt++) {
          try {
            await page.goto(route, { waitUntil: 'domcontentloaded' });
            break;
          } catch (err) {
            if (attempt >= 4) throw err;
            await page.waitForTimeout(3000);
          }
        }
        await page.waitForLoadState('networkidle').catch(() => {});
        await page.waitForTimeout(600);
        await page.screenshot({ path: path.join(dir, `${slug(route)}.png`), fullPage: false });
      };

      for (const r of AUTH_ROUTES) await shot(r);

      await page.goto('/login');
      await page.waitForLoadState('networkidle').catch(() => {});
      // A click before hydration submits nothing, so repeat until the app takes us away.
      await expect(async () => {
        await page.getByLabel('Email').fill(EMAIL);
        await page.getByLabel('Password').fill(PASSWORD);
        await page.getByRole('button', { name: /sign in|log in/i }).click();
        await expect(page).not.toHaveURL(/\/login/, { timeout: 15_000 });
      }).toPass({ timeout: 120_000 });

      for (const r of ROUTES) await shot(r);

      // Detail screens: follow the first row of each list, since ids differ per database.
      for (const base of ['/contacts', '/campaigns', '/templates', '/flows', '/integrations']) {
        await page.goto(base, { waitUntil: 'domcontentloaded' });
        const link = page
          .locator(
            `main a[href^="${base}/"]:not([href$="/new"]):not([href$="/segments"]):not([href$="/drips"])`,
          )
          .first();
        if (
          await link.waitFor({ timeout: 20_000 }).then(
            () => true,
            () => false,
          )
        ) {
          const href = await link.getAttribute('href');
          if (href) await shot(href);
        }
      }
      // The inbox with a conversation open (three panes).
      await page.goto('/inbox', { waitUntil: 'domcontentloaded' });
      const conv = page.locator('div.absolute button, div.absolute a').first();
      if (
        await conv.waitFor({ timeout: 20_000 }).then(
          () => true,
          () => false,
        )
      ) {
        await conv.click();
        await page.waitForTimeout(2500);
        await page.screenshot({ path: path.join(dir, 'inbox_open.png') });
      }
    });
  }
}
