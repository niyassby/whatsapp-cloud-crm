/**
 * UI-5: accessibility. axe-core (WCAG 2.0 to 2.2, levels A and AA) over the main screens in both
 * themes, failing on serious or critical problems. The same check runs over more pages from the
 * command line: node e2e/ui/axe-audit.mjs.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { createWorkspace, logIn } from './support/helpers';

const PAGES = [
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
  '/settings/automation',
];
const PUBLIC_PAGES = ['/login', '/signup', '/forgot-password'];

async function problems(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return result.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map(
      (v) =>
        `${v.id} (${v.impact}): ${v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(' '))
          .join(' | ')}`,
    );
}

async function visit(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle').catch(() => undefined);
  // Pages fill in after their data arrives; give them a moment to settle.
  await page.waitForTimeout(500);
}

for (const theme of ['light', 'dark'] as const) {
  test.describe(`${theme} theme`, () => {
    test('public pages have no serious accessibility problems', async ({ browser }) => {
      const context = await browser.newContext({ colorScheme: theme });
      await context.addInitScript((t) => localStorage.setItem('theme', t), theme);
      const page = await context.newPage();
      for (const path of PUBLIC_PAGES) {
        await visit(page, path);
        expect(await problems(page), path).toEqual([]);
      }
      await context.close();
    });

    test('workspace pages have no serious accessibility problems', async ({ browser }) => {
      const ws = await createWorkspace();
      try {
        const page = await logIn(browser, ws.ownerEmail);
        await page.evaluate((t) => localStorage.setItem('theme', t), theme);
        for (const path of PAGES) {
          await visit(page, path);
          expect(await problems(page), path).toEqual([]);
        }
        await page.context().close();
      } finally {
        // The fake WhatsApp number is shared: free it so the next spec can connect it.
        await ws.disconnect();
      }
    });
  });
}
