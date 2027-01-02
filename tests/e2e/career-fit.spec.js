// Texts and buttons of the career that a whole career brings to the screen: long names, large numbers, every line of the Eurotops. Also on the smallest phone.
import { test, expect } from '@playwright/test';
import { waitBeforeTaps } from './taps.js';
import { careerIn, playUntil } from '../../dev/ui/states.js';
import { CLUBS } from '../../src/shared/clubs.js';
import { EURO_CLUBS } from '../../src/shared/euro-clubs.js';
import { createCareer, isOver } from '../../src/shared/league.js';
import euroTexts from '../../src/shared/texts/career-euro.js';
import { isFull, isLong } from '../../src/ui/career/table.js';

const SIZES = [[844, 390], [667, 375], [568, 320]];
const NAMES = [...CLUBS, ...EURO_CLUBS].map((c) => c.name).concat('Blitzfüchse'); // and the first own team
async function open(page, career, { lang = 'de', legend = false } = {}) {
  waitBeforeTaps(page);
  await page.addInitScript(([c, all]) => {
    localStorage.setItem('handball-mega-spiel-career-1', JSON.stringify({ version: 1, slots: [c, null, null] }));
    if (all) localStorage.setItem('handball-mega-spiel-world-1', JSON.stringify({ stars: Object.fromEntries(all.map((id) => [id, 3])) }));
  }, [career, legend ? (await import('../../src/shared/world.js')).COUNTRIES.map((c) => c.id) : null]);
  await page.goto('/?seed=5&quality=low&replay=0&welcome=0&intro=0');
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await page.evaluate(() => __game.manual(true)); // no drawing of the stadium behind the screens: it only takes time
  await page.locator(`[data-screen=menu] [data-v=${lang}]`).tap();
  await page.locator('[data-screen=menu] [data-act=career]').tap();
  if (career) await page.locator('[data-slot="0"] [data-do=open]').tap();
}
const table = (page) => page.locator('[data-screen=careerTable]');
/** Two frames later keepFitting() in parts.js has done its work. */
const settled = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
/** Texts of these elements that stand outside of the box around them (its padding counts as free). */
const outside = (screen, texts, box) => screen.evaluate((node, [texts, box]) => {
  const range = document.createRange();
  return [...node.querySelectorAll(texts)].filter((n) => n.getClientRects().length && n.textContent.trim()).filter((n) => {
    range.selectNodeContents(n);
    const t = range.getBoundingClientRect(), b = n.closest(box).getBoundingClientRect();
    return t.left < b.left || t.right > b.right || t.top < b.top || t.bottom > b.bottom;
  }).map((n) => n.textContent);
}, [texts, box]);

test('the card of the next match never breaks a word of a name', async ({ page }) => {
  await open(page, careerIn('watch'));
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await settled(page);
    const broken = await table(page).evaluate((node, names) => {
      const who = node.querySelector('.who'), u = who.querySelector('u'), range = document.createRange();
      return names.filter(([name, long]) => {
        who.classList.toggle('long', long); u.textContent = name;
        return [...name.matchAll(/[^\s-]+/g)].some((m) => {
          range.setStart(u.firstChild, m.index); range.setEnd(u.firstChild, m.index + m[0].length);
          return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1;
        });
      }).map(([name]) => name);
    }, NAMES.map((name) => [name, isLong(name)]));
    expect(broken, String(width)).toEqual([]);
  }
});

test('a goal difference of a strong child does not touch the number of matches', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  const career = playUntil(createCareer({ team: 'own', teams: 10, legs: 2, difficulty: 'easy', seed: 3 }), () => false, () => [16, 3]); // +234 in 18 matches
  await open(page, career);
  const gap = await table(page).locator('.me').evaluate((row) => {
    const [matches, diff, points] = [...row.querySelectorAll('.num')].map((n) => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); });
    return [diff.left - matches.right, points.left - diff.right];
  });
  for (const px of gap) expect(px).toBeGreaterThanOrEqual(5);
});

test('the button at the end of a season and the choice of the difficulty stay inside of their boxes', async ({ page }) => {
  const over = playUntil(createCareer({ team: 'own', teams: 10, legs: 1, difficulty: 'easy', seed: 3 }), () => false);
  expect(isOver(over)).toBe(true);
  for (const [career, lang] of [[over, 'de'], [over, 'en'], [careerIn('watch'), 'de'], [careerIn('watch'), 'en']]) {
    await open(page, career, { lang, legend: true });
    if (career !== over) await table(page).locator('.level').tap();
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await settled(page);
      if (career !== over) { expect(await outside(table(page), '.levels [data-t]', 'button'), `${lang} ${width}`).toEqual([]); continue; }
      const [button, card] = await table(page).evaluate((n) => ['[data-do=end]', '.next'].map((q) => { const el = n.querySelector(q); el.classList.remove('call'); const r = el.getBoundingClientRect(); return [r.left, r.right]; }));
      expect(button[0] >= card[0] + 4 && button[1] <= card[1] - 4, `${lang} ${width}: ${button} in ${card}`).toBe(true);
    }
  }
});

test('the own result never breaks a word of a name', async ({ page }) => {
  await open(page, careerIn('watch'));
  await table(page).locator('[data-view=results]').tap();
  for (const [width, height] of SIZES) {
    const broken = [];
    await page.setViewportSize({ width, height });
    for (const name of CLUBS.map((c) => c.name).filter((n) => n.length > 11)) {
      await table(page).locator('.own .tm').last().evaluate((side, [text, full, long]) => { side.classList.toggle('full', full); side.classList.toggle('long', long); side.querySelector('u').textContent = text; }, [name, isFull(name), isLong(name)]);
      await settled(page);
      if (await table(page).locator('.own .tm').last().evaluate((side) => {
        const u = side.querySelector('u'), range = document.createRange(), box = u.getBoundingClientRect();
        return [...u.textContent.matchAll(/[^\s-]+/g)].some((m) => {
          range.setStart(u.firstChild, m.index); range.setEnd(u.firstChild, m.index + m[0].length);
          return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1 || range.getBoundingClientRect().right > box.right + 0.5;
        });
      })) broken.push(name);
    }
    expect(broken, String(width)).toEqual([]);
  }
});

test('the lengths of a season fit on their cards', async ({ page }) => {
  for (const lang of ['de', 'en']) {
    await open(page, null, { lang });
    await page.locator('[data-slot="1"] [data-do=create]').tap();
    await page.locator('[data-page=team] [data-do=next]').tap();
    const pick = page.locator('[data-screen=careerPick]');
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await settled(page);
      expect(await outside(pick, '.lengths b,.lengths small,.lengths .time span', 'button'), `${lang} ${width}`).toEqual([]);
    }
  }
});

test('the card of a match of the Eurotops holds its round and the fans, in both languages', async ({ page }) => {
  const home = { ...careerIn('next', { seed: 2 }), fans: 1 };
  for (const lang of ['de', 'en']) {
    await open(page, home, { lang });
    await expect(table(page).locator('.next')).toHaveClass(/euro/);
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await table(page).locator('.next p').evaluate((p, text) => { // at home in a full stadium, the widest line
        p.className = 'in'; p.children[1].textContent = text;
        if (!p.querySelector('.fans')) p.insertAdjacentHTML('beforeend', '<span class="fans"><svg viewBox="0 0 24 24"></svg><span>100 %</span></span>');
      }, lang === 'de' ? 'Heimspiel' : 'Home match');
      await settled(page);
      expect(await outside(table(page), '.next small,.next p>span,.next .fans>span:not(.sr)', '.next'), `${lang} ${width}`).toEqual([]);
    }
  }
});

test('every line about the child fits beside the key of the groups', async ({ page }) => {
  for (const lang of ['de', 'en']) {
    await open(page, careerIn('groups'), { lang });
    await table(page).locator('[data-do=euro]').tap();
    const euro = page.locator('[data-screen=careerEuro]');
    await euro.locator('[data-view=groups]').tap();
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      // before the first round the key explains the rule, afterwards only the arrow
      for (const [key, rule] of [['goal', 'rule'], ['in', 'rule'], ...['goal', 'qualified', 'good', 'need', 'last', 'quarter', 'semi', 'final', 'out', 'second', 'won'].map((k) => [k, 'next'])]) {
        const text = euroTexts[lang][`career.euro.${key}`].replace(/\{\w+\}/, '4');
        await euro.evaluate((n, [note, rule, off]) => { n.querySelector('.line').classList.toggle('off', off); n.querySelector('.note').textContent = note; const k = n.querySelector('.key'); k.hidden = false; k.lastElementChild.textContent = rule; }, [text, euroTexts[lang][`career.euro.${rule}`], ['goal', 'qualified'].includes(key)]);
        await settled(page);
        const gap = await euro.evaluate((n) => { const r = document.createRange(); r.selectNodeContents(n.querySelector('.note')); const k = n.querySelector('.key').getBoundingClientRect(); return (k.width ? k.left : n.querySelector('.line').getBoundingClientRect().right) - r.getBoundingClientRect().right; });
        expect(gap, `${lang} ${width} ${key}`).toBeGreaterThanOrEqual(6);
      }
    }
  }
});

test('an empty cabinet and the best scorer: nothing stands outside of its card', async ({ page }) => {
  for (const lang of ['de', 'en']) {
    await open(page, playUntil(createCareer({ team: 'aue', teams: 10, legs: 1, difficulty: 'easy', seed: 3 }), (c) => c.season.results.length > 2, () => [3, 9]), { lang });
    await table(page).locator('[data-do=cabinet]').tap();
    const cabinet = page.locator('[data-screen=careerCabinet]');
    for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); await settled(page); expect(await outside(cabinet, '.side u,.side dt,.side dd,.side .none', '.side'), `${lang} ${width}`).toEqual([]); }
    await cabinet.locator('[data-do=back]').tap();
    await table(page).locator('[data-do=scorers]').tap();
    const list = page.locator('[data-screen=careerScorers]'), card = list.locator('.who').first();
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      const cut = [];
      for (const name of CLUBS.map((c) => c.name).filter((n) => n.length > 13)) {
        await card.evaluate((who, text) => { who.querySelector('div small').textContent = text; }, name);
        await settled(page);
        if (await card.evaluate((who) => { const r = document.createRange(); r.selectNodeContents(who.querySelector('div small')); return r.getBoundingClientRect().right > who.getBoundingClientRect().right - 5; })) cut.push(name);
      }
      expect(cut, `${lang} ${width}`).toEqual([]);
    }
  }
});

test('the words above the columns of a table do not touch each other', async ({ page }) => {
  const gaps = (screen, sel) => screen.evaluate((node, q) => [...node.querySelectorAll(q)].filter((n) => n.getClientRects().length).flatMap((row) => {
    const boxes = [...row.querySelectorAll('span')].map((n) => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); });
    return boxes.slice(1).map((b, i) => b.left - boxes[i].right);
  }), sel);
  for (const lang of ['de', 'en']) {
    await open(page, careerIn('groups'), { lang });
    for (const [name, sel] of [['careerTable', '.cols'], ['careerEuro', '.groups .top']]) {
      const screen = page.locator(`[data-screen=${name}]`);
      if (name === 'careerEuro') { await table(page).locator('[data-do=euro]').tap(); await screen.locator('[data-view=groups]').tap(); }
      for (const [width, height] of SIZES) {
        await page.setViewportSize({ width, height });
        await settled(page);
        const all = await gaps(screen, sel);
        expect(all.length).toBeGreaterThan(1);
        expect(Math.min(...all), `${name} ${lang} ${width}`).toBeGreaterThanOrEqual(2);
      }
    }
  }
});

test('the list of saves holds a late season and a low place', async ({ page }) => {
  let low = createCareer({ team: 'own', teams: 18, legs: 1, difficulty: 'easy', seed: 3 }); // place 18, season 30
  low = { ...playUntil(low, () => false, () => [2, 15]) };
  low = { ...low, season: { ...low.season, nr: 30 } };
  for (const lang of ['de', 'en']) {
    await open(page, low, { lang });
    await table(page).locator('[data-act=career]').tap();
    const saves = page.locator('[data-screen=careerStart]');
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await settled(page);
      expect(await outside(saves, '.rank,.run b,.run>span', '[data-slot]'), `${lang} ${width}`).toEqual([]);
    }
  }
});

test('a draw has the same word on the end card and beside the result', async ({ page }) => {
  await open(page, playUntil(createCareer({ team: 'own', teams: 18, legs: 2, difficulty: 'easy', seed: 3 }), (c) => c.season.results.length > 11, () => [8, 8]));
  await table(page).locator('[data-view=results]').tap();
  await expect(table(page).locator('.top em')).toHaveText('Unentschieden! +1');
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await settled(page);
    expect(await outside(table(page), '.top h3,.top em', '.list'), String(width)).toEqual([]);
  }
});
