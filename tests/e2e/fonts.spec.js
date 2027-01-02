// Texts fit with a wide font as well. All browser tests use it, see docs/architecture.md, "Font of the browser tests".
import { test, expect } from '@playwright/test';
import { waitBeforeTaps } from './taps.js';
import { careerIn } from '../../dev/ui/states.js';

test('the tests run with the wide font', async ({ page }) => {
  test.skip(process.env.E2E_FONT === 'system', 'the fonts of this computer were asked for');
  await page.goto('/?intro=0&quality=low&welcome=0');
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  const wide = await page.evaluate(() => {
    const g = document.createElement('canvas').getContext('2d');
    return [getComputedStyle(document.querySelector('.hms')).fontFamily, 'system-ui', 'sans-serif'].map((family) => { g.font = `900 100px ${family}`; return Math.round(g.measureText('Hagebutten Hagen').width); });
  });
  for (const width of wide) expect(Math.abs(width - 1065), `${width}: DejaVu Sans is missing, install fonts-dejavu-core. On a Mac use E2E_FONT=system`).toBeLessThan(15); // the next font, Inter, has 935
});

test('no name is cut at the end of a season and in the Eurotops, also after the phone was turned', async ({ page }) => {
  waitBeforeTaps(page);
  const open = async (kind) => {
    await page.goto('/?seed=5&quality=low&replay=0&welcome=0&intro=0');
    await page.evaluate((c) => localStorage.setItem('handball-mega-spiel-career-1', JSON.stringify(c)), { version: 1, slots: [careerIn(kind), null, null] });
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
    await page.locator('[data-screen=menu] [data-act=career]').tap();
    await page.locator('[data-slot="0"] [data-do=open]').tap();
  };
  const fits = async (name) => {
    const screen = page.locator(`[data-screen=${name}]`);
    await expect(screen).toBeVisible();
    for (const [width, height] of [[844, 390], [667, 375], [568, 320]]) {
      await page.setViewportSize({ width, height });
      const { cut, count } = await screen.evaluate(async (node) => {
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const text = document.createRange(), all = [...node.querySelectorAll('u,h2')].filter((n) => n.clientWidth);
        return { count: all.length, cut: all.filter((n) => { text.selectNodeContents(n); return text.getBoundingClientRect().width > n.getBoundingClientRect().width + 0.05; }).map((n) => n.textContent) };
      });
      expect(count).toBeGreaterThan(5);
      expect(cut, `${name} ${width}`).toEqual([]);
    }
  };
  await open('qualified');
  await page.locator('[data-screen=careerTable] [data-do=end]').tap();
  await fits('careerSeason');
  await open('groups');
  await page.locator('[data-screen=careerTable] [data-do=euro]').tap();
  await fits('careerEuro');
});
