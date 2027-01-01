import { test as base, expect } from '@playwright/test';
import { waitBeforeTaps } from './taps.js';

// Every test fails on an uncaught error or a request to another host.
const test = base.extend({
  page: async ({ page }, use) => {
    waitBeforeTaps(page);
    const problems = [];
    page.on('pageerror', (e) => problems.push(e.stack || e.message));
    page.on('console', (m) => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
    page.on('request', (r) => { if (!/^(http:\/\/localhost:\d+|data:|blob:)/.test(r.url())) problems.push('request: ' + r.url()); });
    await use(page);
    expect(problems).toEqual([]);
  },
});
const mode = (page) => page.evaluate(() => __game.mode);

test('the menu opens the career and comes back', async ({ page }) => {
  await page.goto('/?intro=0&quality=low&welcome=0');
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await page.getByRole('button', { name: 'Karriere' }).tap();
  await expect.poll(() => mode(page)).toBe('career');
  await expect(page.locator('[data-screen=careerStart]')).toBeVisible();
  await expect(page.locator('[data-slot]')).toHaveCount(3);
  await page.locator('[data-screen=careerStart] [data-act=quit]').tap();
  await expect.poll(() => mode(page)).toBe('menu');
});

test('the buttons of the menu fit on small phones', async ({ page }) => {
  for (const [width, height] of [[844, 390], [667, 375], [568, 320]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/?intro=0&quality=low&welcome=0');
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
    await page.waitForTimeout(500); // the buttons come in with a short movement
    const boxes = await page.locator('.hms-menu button').evaluateAll((all) => all.map((b) => { const r = b.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
    boxes.forEach(([l, t, r, b], i) => {
      expect(l >= 0 && t >= 0 && r <= width && b <= height, `${width}: button ${i}`).toBe(true);
      for (const [l2, t2, r2, b2] of boxes.slice(i + 1)) expect(l < r2 && l2 < r && t < b2 && t2 < b, `${width}: button ${i} under another one`).toBe(false);
    });
  }
});
