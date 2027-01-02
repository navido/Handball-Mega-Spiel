// Pictures of the stadiums of the clubs, with the real view code in a browser without a window.
//
//   node scripts/stadium-preview.mjs kassel                     four sheets of one club: sizes 1, 2, 3, and studies of the landmark, the plan and the fronts. And every number of the test beside its limit
//   node scripts/stadium-preview.mjs kassel --size 3            only one size, faster. 0 = only the studies
//   node scripts/stadium-preview.mjs kassel berlin aue --sheet  one sheet that compares several clubs. Also: league1, league2, league3, europe, all
//   node scripts/stadium-preview.mjs dev/view/example.js        a stadium file that is not in the game
//   node scripts/stadium-preview.mjs --parts                    the larger building parts of the kit, each one with the lines that build it
//   --out <folder>                                              where the pictures go. Without it: stadium-preview/, which git ignores
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { checkStadium, readStadium, tableOf } from '../dev/view/check.js';
import { CITIES, EUROPE } from '../src/view/cities/index.js';
import { CLUBS } from '../src/shared/clubs.js';

for (const pipe of [process.stdout, process.stderr]) pipe.on('error', () => {}); // `| head` closes the pipe early. The sheets must still be finished
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), take = (name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const out = resolve(take('--out') || join(root, 'stadium-preview')), only = take('--size'), sheet = args.includes('--sheet'), parts = args.includes('--parts');
const wanted = args.filter((a) => !a.startsWith('--'));
if (!wanted.length && !parts) { console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n')); process.exit(1); }

const files = wanted.filter((a) => a.endsWith('.js')).map((f) => resolve(f));
const contents = `import './dev/view/stadium.js';\n${files.map((f, i) => `import f${i} from ${JSON.stringify(f)};`).join('\n')}\nwindow.extra = [${files.map((_, i) => `stadium.add(f${i})`).join(', ')}];`;
const code = (await build({ stdin: { contents, resolveDir: root }, bundle: true, write: false, format: 'iife' })).outputFiles[0].text;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } }), paper = await browser.newPage();
  page.on('pageerror', (e) => { failed = true; console.error('ERROR', e.message); }); page.on('console', (m) => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
  await page.setContent('<style>body{margin:0}canvas{display:block;width:844px;height:390px}</style><canvas id="c"></canvas>'); await page.addScriptTag({ content: code });
  const extra = await page.evaluate(() => window.extra), known = await page.evaluate(() => stadium.ids()), europe = EUROPE;
  const ids = [...extra, ...wanted.filter((a) => !a.endsWith('.js')).flatMap((a) => (a === 'all' ? known : a === 'europe' ? europe : /^league[123]$/.test(a) ? CLUBS.filter((c) => c.league === Number(a[6])).map((c) => c.id) : [a]))];
  for (const id of ids) if (!known.includes(id) && !extra.includes(id)) throw new Error(`no stadium "${id}"`);
  mkdirSync(out, { recursive: true });
  // tiles: [{ url, text }]
  const print = async (file, tiles, columns, width) => {
    await paper.setViewportSize({ width: columns * (width + 4) + 4, height: 400 });
    await paper.setContent(`<body style="margin:0;background:#1b2230;font:600 14px sans-serif;color:#fff"><div style="display:grid;grid-template-columns:repeat(${columns},${width}px);gap:4px;padding:4px">${tiles.map((t) => `<figure style="margin:0"><img src="${t.url}" style="width:100%;display:block"><figcaption style="padding:2px 4px 6px">${t.text}</figcaption></figure>`).join('')}</div>`);
    await paper.screenshot({ path: join(out, file), fullPage: true }); console.log(join(out, file));
  };
  const stand = (id, size, fill) => page.evaluate(([i, s, f]) => stadium.stand(i, s, f), [id, size, fill]), shoot = (what) => page.evaluate((w) => stadium.shoot(w), what);
  const note = ({ calls, triangles }) => `${calls} calls, ${Math.round(triangles / 1000)}k triangles`;

  if (parts) await print('parts.png', (await page.evaluate(() => stadium.parts())).map((p) => ({ url: p.url, text: `${p.name} &nbsp; <small>${p.triangles} triangles</small><br><code style="font-size:11px;font-weight:400">${p.code.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</code>` })), 4, 400);
  if (sheet) {
    const tiles = [[], []], columns = Math.min(4, ids.length), rows = [];
    for (const id of ids) {
      const size = only ? Number(only) : 3, [name, mark, stub] = await page.evaluate((i) => stadium.names(i), id); await stand(id, size, 0.9);
      tiles[0].push({ ...await shoot({ out: 3 }), text: `<b>${id}</b> ${name}, ${mark}${stub ? ' (STUB)' : ''}` }); tiles[1].push({ ...await shoot({ menu: true }), text: '' });
    }
    for (let i = 0; i < ids.length; i += columns) for (const t of tiles) rows.push(...t.slice(i, i + columns), ...Array.from({ length: Math.max(0, columns - t.slice(i, i + columns).length) }, () => ({ url: '', text: '' })));
    await print(`sheet-${wanted.length > 3 ? `${ids.length}-clubs` : wanted.map((w) => w.replace(/.*\/|\.js$/g, '')).join('-')}.png`, rows, columns, 480);
  } else for (const id of ids) {
    const euro = europe.includes(id), path = extra.includes(id) ? files[extra.indexOf(id)] : id === 'own' ? null : join(root, 'src/view/cities', `${id}.js`);
    // the same checks as in tests/unit/cities.test.js. A file from another folder imports the kit from another place
    const result = checkStadium(extra.includes(id) ? (await import(pathToFileURL(path))).default : CITIES[id], { sizes: euro ? [3] : [1, 2, 3] }), text = path && readStadium(readFileSync(path, 'utf8').replace(/from\s*(['"])[^'"\n]*\/kit\/parts\.js\1/g, "from '../kit/parts.js'")), errors = [...result.errors, ...(text ? text.errors : [])];
    console.log(errors.length ? `${id}: NOT FINISHED, the test finds ${errors.length} mistake${errors.length > 1 ? 's' : ''}\n- ${errors.join('\n- ')}` : `${id}: the test is green`); console.log(tableOf(result, text && text.size));
    for (const size of only === null ? (euro ? [3] : [1, 2, 3]) : [Number(only)].filter(Boolean)) {
      const tiles = [], add = async (what, text) => { const p = await shoot(what); tiles.push({ url: p.url, text: `${text} &nbsp; <small>${note(p)}</small>` }); }, ms = await stand(id, size, 1);
      for (const t of [1, 3, 4.6]) await add({ out: t }, `size ${size}, flight ${t} s`);
      await add({ out: 7.6 }, 'flight 7.6 s, inside, light show'); await add({ match: 'attack' }, 'match, attack, full stands'); await add({ match: 'break' }, 'match, fast break, full stands'); await add({ menu: true }, 'behind the menus, full stands'); await add({ roof: true }, 'roof, from the court upwards');
      await stand(id, size, 0); await add({ match: 'break' }, 'match, empty stands (fill 0)');
      await print(`${id}-size${size}.png`, tiles, 3, 620); console.log(`  built in ${ms} ms`);
    }
    if (only === null || only === '0') await print(`${id}-studies.png`, (await page.evaluate((i) => stadium.studies(i), id)).map((p) => ({ url: p.url, text: p.name })), 3, 520);
  }
} catch (e) { failed = true; console.error(e.message); } finally { await browser.close(); }
process.exit(failed ? 1 : 0);
