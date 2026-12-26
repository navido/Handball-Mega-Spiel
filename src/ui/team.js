// The team editor: crest and name, kit, players. The 3D preview is the view behind it.
import { t } from '../shared/i18n.js';
import { crestSvg, SHAPES, SYMBOLS } from '../shared/crest.js';
import { inkOn } from '../shared/color.js';
import { cleanTeam, HAIR_COLORS, HAIR_STYLES, nextNumber, PALETTE, PATTERNS, PLAYER_NAME_MAX, shuffle, SKINS, TEAM_NAME_MAX } from '../shared/team.js';
import { cleanProgress, lockedBy } from '../shared/world.js';
import { HAIR_ICONS, ICONS, patternIcon, symbolIcon } from './icons.js';

const TABS = ['crest', 'kit', 'player'];
const UNDO_MAX = 40;

const option = (set, v, label, inner = '', style = '') => `<button type="button" role="radio" data-set="${set}" data-v="${v}" ${label ? `data-l="${label}"` : ''} style="${style}">${inner}</button>`;
const row = (key, buttons, cls = '') => `<div class="hms-opt"><span data-t="${key}"></span><div class="${cls}" role="radiogroup" data-l="${key}">${buttons.join('')}</div></div>`;
const swatches = (set) => Object.entries(PALETTE).map(([k, hex]) => option(set, k, `color.${k}`, '<i></i>', `--c:${hex};--ink:${inkOn(hex)}`));
const tones = (set, list, label) => list.map((hex, i) => option(set, hex, '', '<i></i>', `--c:${hex};--ink:${inkOn(hex)}`).replace('<button', `<button data-n="${label}" data-i="${i + 1}"`));
const KINDS = { symbol: 'symbols', pattern: 'patterns' }; // choices that the world trip unlocks
const padlock = `<em>${ICONS.lock}</em>`;
const shape = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SHAPES[k]}" fill="currentColor"/></svg>`;
const input = (name, max, label) => `<input type="text" data-in="${name}" data-l="${label}" maxlength="${max}" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="done">`;

export const teamHtml = `<div class="hms-screen hms-team" data-screen="team" role="dialog" data-l="team.title" hidden>
<div class="hms-panel">
  <div class="hms-tabs"><div class="hms-seg" role="radiogroup" data-l="team.title">${TABS.map((k) => `<button type="button" role="radio" data-set="tab" data-v="${k}"><span data-t="team.tab.${k}"></span></button>`).join('')}</div>
    <button type="button" class="tool" data-do="undo" data-l="team.undo">${ICONS.undo}</button><button type="button" class="tool" data-do="dice" data-l="team.dice">${ICONS.dice}</button></div>
  <div class="hms-page" data-page="crest">
    <div class="hms-opt"><span data-t="team.name"></span>${input('team', TEAM_NAME_MAX, 'team.name')}</div>
    ${row('team.shape', Object.keys(SHAPES).map((k) => option('shape', k, `shape.${k}`, shape(k))), 'pics')}
    ${row('team.symbol', Object.keys(SYMBOLS).map((k) => option('symbol', k, `symbol.${k}`, symbolIcon(k) + padlock)), 'pics two')}
    ${row('team.color', swatches('crestColor'), 'dots')}
  </div>
  <div class="hms-page" data-page="kit">
    ${row('team.shirt', swatches('shirt'), 'dots')}
    ${row('team.accent', swatches('accent'), 'dots')}
    ${row('team.pattern', PATTERNS.map((k) => option('pattern', k, `pattern.${k}`, patternIcon(k) + padlock)), 'pics')}
    ${row('team.shorts', swatches('shorts'), 'dots')}
  </div>
  <div class="hms-page" data-page="player">
    <div class="hms-squad" role="radiogroup" data-l="team.tab.player">${[0, 1, 2, 3, 4, 5, 6].map((i) => option('player', i, ''))
    .join('')}</div>
    <div class="hms-opt"><span data-t="team.name"></span>${input('player', PLAYER_NAME_MAX, 'team.playerName')}
      <div class="hms-nr" role="group" data-l="team.number"><button type="button" data-do="less" data-l="team.less">−</button><b data-nr aria-live="polite"></b><button type="button" data-do="more" data-l="team.more">+</button></div></div>
    ${row('team.hairStyle', HAIR_STYLES.map((k) => option('hairStyle', k, `hair.${k}`, HAIR_ICONS[k])), 'pics')}
    ${row('team.hair', tones('hair', HAIR_COLORS, 'team.hair'), 'dots')}
    ${row('team.skin', tones('skin', SKINS, 'team.skin'), 'dots')}
  </div>
</div>
<div class="hms-badge ink"><span data-crest-own></span><b data-name-own></b></div>
<div class="hms-note" role="status" hidden></div>
<button type="button" class="go" data-act="teamDone">${ICONS.check}<span data-t="team.done"></span></button>
</div>`;

// node: the element made from teamHtml. onChange(team) after every change, onFocus(player index | null) for the camera.
export function createTeamEditor(node, { team: start, onChange, onFocus }) {
  let progress = cleanProgress(null), noteTimer = 0;
  let team = cleanTeam(start), tab = 'crest', player = 0, history = [], typing = null;
  const $ = (sel) => node.querySelector(sel);
  const note = $('.hms-note');
  const inputs = { team: $('[data-in=team]'), player: $('[data-in=player]') };

  const current = () => {
    const p = team.players[player];
    return {
      tab, player: String(player), shape: team.crest.shape, symbol: team.crest.symbol, crestColor: team.crest.color,
      shirt: team.kit.shirt, accent: team.kit.accent, shorts: team.kit.shorts, pattern: team.kit.pattern, ...p.look,
    };
  };

  function render() {
    const now = current(), p = team.players[player];
    for (const b of node.querySelectorAll('[data-set]')) {
      const on = now[b.dataset.set] === b.dataset.v;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
      if (KINDS[b.dataset.set]) {
        const land = lockedBy(progress, KINDS[b.dataset.set], b.dataset.v), text = t(b.dataset.l);
        b.classList.toggle('locked', !!land);
        b.setAttribute('aria-label', land ? `${text}. ${t('team.locked', { land: t(`country.${land}`) })}` : text);
      }
    }
    for (const page of node.querySelectorAll('[data-page]')) page.hidden = page.dataset.page !== tab;
    node.querySelectorAll('[data-set=player]').forEach((b, i) => {
      b.textContent = team.players[i].nr;
      b.setAttribute('aria-label', i ? team.players[i].name : t('team.keeper', { name: team.players[i].name }));
    });
    for (const b of node.querySelectorAll('[data-n]')) b.setAttribute('aria-label', `${t(b.dataset.n)} ${b.dataset.i}`);
    // never change the text under a typing child
    if (typing !== 'team') inputs.team.value = team.name;
    if (typing !== 'player') inputs.player.value = p.name;
    $('[data-nr]').textContent = p.nr;
    $('[data-do=undo]').disabled = !history.length;
    $('[data-crest-own]').innerHTML = crestSvg({ ...team.crest, color: PALETTE[team.crest.color] });
    $('[data-name-own]').textContent = tab === 'player' ? p.name : team.name;
    $('.hms-badge').classList.toggle('long', $('[data-name-own]').textContent.length > 11);
    node.style.setProperty('--shirt', PALETTE[team.kit.shirt]);
    node.style.setProperty('--accent', PALETTE[team.kit.accent]);
  }

  const remember = () => { history.push(JSON.stringify(team)); if (history.length > UNDO_MAX) history.shift(); };
  function change(next, keep = true) {
    next = cleanTeam(next);
    if (JSON.stringify(next) !== JSON.stringify(team)) {
      if (keep) remember();
      team = next;
      onChange?.(team);
    }
    render();
  }
  const withPlayer = (patch) => ({ ...team, players: team.players.map((p, i) => (i === player ? { ...p, ...patch } : p)) });
  const focus = () => onFocus?.(tab === 'player' ? player : null);

  function choose(set, v) {
    if (set === 'tab') { tab = v; focus(); return render(); }
    if (set === 'player') { player = Number(v); focus(); return render(); }
    const land = KINDS[set] && lockedBy(progress, KINDS[set], v);
    if (land) {
      note.textContent = t('team.locked', { land: t(`country.${land}`) }); note.hidden = false;
      clearTimeout(noteTimer); noteTimer = setTimeout(() => { note.hidden = true; }, 2200);
      return undefined;
    }
    if (set === 'shape' || set === 'symbol') return change({ ...team, crest: { ...team.crest, [set]: v } });
    if (set === 'crestColor') return change({ ...team, crest: { ...team.crest, color: v } });
    if (set in team.kit) return change({ ...team, kit: { ...team.kit, [set]: v } });
    return change(withPlayer({ look: { ...team.players[player].look, [set]: v } }));
  }
  const free = (kind, list) => (Array.isArray(list) ? list : Object.keys(list)).filter((v) => !lockedBy(progress, kind, v));
  const tools = {
    undo() { if (history.length) { team = cleanTeam(JSON.parse(history.pop())); onChange?.(team); render(); } },
    dice() { change(shuffle(team, tab, { index: player, names: t('team.names').split(','), symbols: free('symbols', SYMBOLS), patterns: free('patterns', PATTERNS) })); },
    less() { change(withPlayer({ nr: nextNumber(team.players, player, -1) })); },
    more() { change(withPlayer({ nr: nextNumber(team.players, player, 1) })); },
  };

  node.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.set) choose(b.dataset.set, b.dataset.v);
    else if (b?.dataset.do) tools[b.dataset.do]();
  });
  for (const [name, field] of Object.entries(inputs)) {
    let saved = false;
    field.addEventListener('focus', () => { typing = name; saved = false; });
    field.addEventListener('input', () => {
      const before = JSON.stringify(team);
      if (!saved) remember();
      change(name === 'team' ? { ...team, name: field.value } : withPlayer({ name: field.value }), false);
      // one undo step for the whole word
      if (!saved && JSON.stringify(team) === before) { history.pop(); render(); } else saved = true;
    });
    field.addEventListener('keydown', (e) => { if (e.key === 'Enter') field.blur(); });
    field.addEventListener('blur', () => {
      typing = null; render();
      node.ownerDocument.defaultView.scrollTo(0, 0); // iOS moves the page for the keyboard
    });
  }

  return {
    render,
    setProgress(next) { progress = next; render(); },
    open() { tab = 'crest'; player = 0; history = []; focus(); render(); },
  };
}
