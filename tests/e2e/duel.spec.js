import { expect, test as base } from '@playwright/test';
import { waitBeforeTaps } from './taps.js';

// Two pages, both fail on an uncaught error or a request to another host.
const test = base.extend({
  phones: async ({ browser, contextOptions }, use) => {
    const problems = [], list = [];
    for (const n of [1, 2]) {
      const page = await (await browser.newContext(contextOptions)).newPage();
      page.on('pageerror', (e) => problems.push(`${n}: ${e.stack || e.message}`));
      page.on('request', (r) => { if (!/^(http:\/\/localhost:\d+|data:|blob:)/.test(r.url())) problems.push('request: ' + r.url()); });
      waitBeforeTaps(page);
      list.push(page);
    }
    await use(list);
    expect(problems).toEqual([]);
    for (const page of list) await page.context().close();
  },
});
const open = async (page, query = '') => {
  await page.goto('/?intro=0&quality=low&welcome=0' + query);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
};
const act = (page, screen, name) => page.locator(`[data-screen=${screen}] [data-act=${name}]`);
const mode = (page) => page.evaluate(() => __game.mode);
const both = (phones, fn) => Promise.all(phones.map(fn));
const save = (page, key, value) => page.addInitScript(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [`handball-mega-spiel-${key}-1`, value]);

async function connect([host, guest]) {
  await act(host, 'menu', 'link').tap(); await act(guest, 'menu', 'link').tap();
  await act(host, 'link', 'host').tap(); await act(guest, 'link', 'join').tap();
  await expect(host.locator('[data-r=qr] svg')).toBeVisible();
  await expect(guest.locator('.hms-link video')).toBeVisible();
  const field = (page) => page.locator('[data-r=paste]');
  await field(guest).fill('H1O~wrong');
  await expect(guest.locator('.hms-link .warn')).not.toBeEmpty();
  await field(guest).fill(await host.evaluate(() => __game.duel.code));
  await expect(guest.locator('[data-r=qr] svg')).toBeVisible();
  await act(host, 'link', 'answer').tap();
  await field(host).fill(await guest.evaluate(() => __game.duel.code));
  await both([host, guest], (p) => expect(p.locator('[data-screen=lobby]')).toBeVisible());
}

test('two phones connect, choose a hall, play both halves, play again and part', async ({ phones }) => {
  test.slow(); // two pages without a graphics card: close to the normal limit when other work runs on the machine
  const [host, guest] = phones;
  await save(host, 'world', { stars: { germany: 1 }, losses: {} });
  await save(guest, 'team', { name: 'Superbären', kit: { shirt: 'blue' } });
  await open(host, '&half=6&seed=5'); await open(guest);
  await connect(phones);
  await expect(host.locator('[data-screen=lobby] [data-name="1"]')).toHaveText('Superbären');
  await expect(guest.locator('[data-screen=lobby] [data-name="0"]')).toHaveText('Superbären');
  await expect(act(guest, 'lobby', 'kick')).toBeHidden();
  // the host has won in Germany, so Australia is open. The guest may play there too
  await act(host, 'lobby', 'hallAfter').tap();
  await expect.poll(() => guest.evaluate(() => __game.country)).toBe('australia');
  await act(host, 'lobby', 'kick').tap();
  await both(phones, (p) => expect.poll(() => mode(p)).toBe('match'));

  // The guest pushes up: on the own screen +x, in the sim of the host -x
  await expect.poll(() => guest.evaluate(() => __game.state.phase)).toBe('play');
  const names = await both(phones, (p) => p.evaluate(() => __game.state.players.map((q) => q.name)));
  expect(names[1]).toEqual([...names[0].slice(7), ...names[0].slice(0, 7)]);

  await act(guest, 'match', 'pause').tap();
  await expect(host.locator('[data-screen=pause]')).toBeVisible();
  await expect(act(host, 'pause', 'restart')).toBeHidden();
  await act(host, 'pause', 'resume').tap();
  await expect(guest.locator('[data-screen=pause]')).toBeHidden();

  await both(phones, (p) => expect(p.locator('[data-screen=halftime]')).toBeVisible({ timeout: 60_000 }));
  await act(guest, 'halftime', 'halftime').tap();
  await both(phones, (p) => expect.poll(() => p.evaluate(() => `${__game.mode} ${__game.state.half}`)).toBe('match 2'));
  await both(phones, (p) => expect(p.locator('[data-screen=end]')).toBeVisible({ timeout: 60_000 }));
  const scores = await both(phones, (p) => p.evaluate(() => [...__game.state.score]));
  expect(scores[1]).toEqual([...scores[0]].reverse());
  expect(await host.evaluate(() => __game.progress.stars)).toEqual({ germany: 1 }); // a duel counts for nothing
  await expect(act(guest, 'end', 'lobby')).toBeHidden();

  await act(guest, 'end', 'restart').tap();
  await both(phones, (p) => expect.poll(() => p.evaluate(() => `${__game.mode} ${__game.state.half}`)).toBe('match 1'));
  await act(host, 'match', 'pause').tap();
  await act(host, 'pause', 'quit').tap();
  await expect(guest.locator('.hms-link .warn')).toHaveText('Die Verbindung ist weg.');
  expect(await host.evaluate(() => [__game.mode, __game.teams[1].id === 'rival', __game.duel.role])).toEqual(['menu', false, null]);
  // the own world trip goes on where it was
  await act(guest, 'link', 'quit').tap();
  expect(await guest.evaluate(() => [__game.mode, __game.country])).toEqual(['menu', 'germany']);
});

test('the thumb of the guest steers the own team in the sim of the host', async ({ phones }) => {
  const [host, guest] = phones;
  await open(host, '&seed=5'); await open(guest);
  await connect(phones);
  await act(host, 'lobby', 'kick').tap();
  await expect.poll(() => host.evaluate(() => __game.state.phase)).toBe('play');
  await expect.poll(() => guest.evaluate(() => __game.state.phase)).toBe('play');
  const cdp = await guest.context().newCDPSession(guest), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 0 }] });
  await touch('touchStart', 200, 220); await touch('touchMove', 230, 220); await touch('touchMove', 260, 220);
  // to the right on the own screen is +z on both phones
  await expect.poll(() => host.evaluate(() => { const s = __game.state, p = s.players[s.possession === 1 ? s.controlled : s.away.controlled]; return s.phase === 'play' && p ? p.z : 0; })).toBeGreaterThan(5);
  await touch('touchEnd');
});

test('a drawn QR code can be read again, and an invitation from the camera app opens the connection', async ({ phones }) => {
  const [host, guest] = phones;
  await open(host);
  await act(host, 'menu', 'link').tap(); await act(host, 'link', 'host').tap();
  await expect(host.locator('[data-r=qr] svg')).toBeVisible();
  const data = await host.evaluate(async () => {
    const svg = document.querySelector('[data-r=qr] svg').outerHTML.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"'), img = new Image();
    img.src = `data:image/svg+xml,${encodeURIComponent(svg)}`; await img.decode();
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = c.height = 400; g.drawImage(img, 0, 0);
    return [...g.getImageData(0, 0, 400, 400).data];
  });
  const jsQR = (await import('jsqr')).default, code = await host.evaluate(() => __game.duel.code);
  expect((jsQR.default || jsQR)(Uint8ClampedArray.from(data), 400, 400).data).toBe(code);
  await guest.goto(`/?intro=0&quality=low&welcome=0#${code}`);
  await expect(guest.locator('[data-r=qr] svg')).toBeVisible();
  expect(new URL(guest.url()).hash).toBe('');
});

test('inside a frame the game says why two phones do not work there', async ({ page }) => {
  await page.goto('/');
  await page.setContent('<iframe src="/single.html?quality=low" style="width:800px;height:370px"></iframe>');
  const inside = page.frameLocator('iframe');
  await inside.locator('[data-act=link]').tap();
  await expect(inside.locator('[data-screen=link]')).toContainText('Vorschau');
});
