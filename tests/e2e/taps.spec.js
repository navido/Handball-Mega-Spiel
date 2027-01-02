// The helper of all other browser tests, see taps.js.
import { test, expect } from '@playwright/test';
import { waitBeforeTaps } from './taps.js';

test('a test taps on the world map only when the camera has come down and nothing can scroll', async ({ page }) => {
  waitBeforeTaps(page);
  await page.goto('/?seed=5&half=20&intro=0&quality=low&replay=0&welcome=0');
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  const before = await page.evaluate(() => { // the camera comes down slowly, in about four seconds, as on a slow machine
    const ui = document.querySelector('.hms'), below = () => ui.scrollHeight - ui.clientHeight;
    window.taps = []; addEventListener('pointerdown', () => taps.push([below(), ui.scrollTop]), true);
    document.querySelector('[data-act=world]').click(); __game.manual(true); __game.run(0);
    setInterval(() => { if (__game.mode === 'world') __game.run(0); }, 40);
    return below();
  });
  expect(before).toBeGreaterThan(50); // markers below the screen
  await page.getByRole('button', { name: 'Anpfiff!' }).tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('match');
  expect(await page.evaluate(() => taps)).toEqual([[0, 0]]);
});

test('a map that a test has stopped can still be tapped', async ({ page }) => {
  waitBeforeTaps(page);
  await page.goto('/?seed=5&half=20&intro=0&quality=low&replay=0&welcome=0');
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await page.evaluate(() => { document.querySelector('[data-act=world]').click(); __game.manual(true); __game.run(0); });
  await page.getByRole('button', { name: 'Anpfiff!' }).tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('match');
});
