/* global document, localStorage, getComputedStyle */
/**
 * Responsive audit: at 360, 768, 1024 and 1440 px the page body must never scroll sideways
 * (wide tables scroll inside their own container). Run against a running stack:
 *   node e2e/ui/overflow-audit.mjs
 * Prints each route that overflows with the widest offending elements; exits 1 if any.
 * Env: UI_WEB_URL, UI_EMAIL, UI_PASSWORD, OVERFLOW_ROUTES (comma list).
 */
import { chromium } from '@playwright/test';

const WEB = process.env.UI_WEB_URL ?? 'http://localhost:3000';
const EMAIL = process.env.UI_EMAIL ?? 'owner@demo.test';
const PASSWORD = process.env.UI_PASSWORD ?? 'demo-password-123';
const WIDTHS = [360, 768, 1024, 1440];
const ROUTES = (
  process.env.OVERFLOW_ROUTES ??
  [
    '/inbox',
    '/dashboard',
    '/reports',
    '/contacts',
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
    '/settings/security',
    '/settings/whatsapp',
    '/settings/channels',
    '/settings/inbox',
    '/settings/contacts',
    '/settings/automation',
    '/settings/ai',
    '/settings/api-keys',
    '/settings/webhooks',
    '/settings/billing',
    '/settings/audit',
    '/settings/privacy',
    '/settings/whatsapp-tools',
    '/partner',
    '/admin',
  ].join(',')
).split(',');

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.addInitScript(() => localStorage.setItem('theme', 'light'));
const page = await context.newPage();

await page.goto(`${WEB}/login`);
await page.waitForLoadState('networkidle').catch(() => {});
for (let attempt = 0; attempt < 4 && page.url().includes('/login'); attempt++) {
  await page.getByLabel('Email').fill(EMAIL);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: /log in/i }).click();
  await page.waitForTimeout(3000);
}

let failures = 0;
for (const width of WIDTHS) {
  await page.setViewportSize({ width, height: width < 600 ? 800 : 900 });
  for (const route of ROUTES) {
    await page.goto(`${WEB}${route}`, { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(600);
    const result = await page.evaluate(() => {
      const root = document.documentElement;
      const sideways = root.scrollWidth - root.clientWidth;
      if (sideways <= 1) return { sideways: 0, offenders: [] };
      const offenders = [...document.body.querySelectorAll('*')]
        .filter((el) => {
          // Elements inside their own horizontal scroller are fine.
          for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
            const ox = getComputedStyle(p).overflowX;
            if (
              (ox === 'auto' || ox === 'scroll' || ox === 'hidden') &&
              p.scrollWidth <= p.clientWidth + 1
            )
              continue;
            if (ox === 'auto' || ox === 'scroll') return false;
          }
          return el.getBoundingClientRect().right > root.clientWidth + 1;
        })
        .slice(0, 4)
        .map(
          (el) =>
            `${el.tagName.toLowerCase()}.${String(el.className.baseVal ?? el.className).slice(0, 50)}`,
        );
      return { sideways, offenders };
    });
    if (result.sideways > 0) {
      failures++;
      console.log(
        `FAIL ${String(width).padStart(4)} ${route}  +${result.sideways}px  ${result.offenders.join(' | ')}`,
      );
    }
  }
  console.log(`done ${width}px`);
}

await browser.close();
console.log(failures === 0 ? '\nNo page scrolls sideways.' : `\n${failures} page(s) overflow.`);
process.exit(failures === 0 ? 0 : 1);
