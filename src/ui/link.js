// Two phones: the screen that connects them and the screen before the match. duel.js and main.js decide what they show.
import { t } from '../shared/i18n.js';

export const linkHtml = (btn, crest) => `
<div class="hms-screen hms-over hms-link" data-screen="link" role="dialog" aria-modal="true" data-l="link.title" hidden><div class="hms-card">
  <div class="pic" data-r="pic"><video playsinline muted hidden></video><div data-r="qr"></div></div>
  <div class="side-by"><h2 data-t="link.title" data-r="title"></h2><p data-r="text"></p><p class="warn" data-r="warn" role="alert"></p>
    <div class="hms-row" data-r="pick">${btn('host', 'go', 'duel', 'link.host')}${btn('join', 'go', 'play', 'link.join')}</div>
    ${btn('answer', 'go', 'play', 'link.next')}<input data-r="paste" autocomplete="off" autocapitalize="off" spellcheck="false" data-l="link.paste">
    <div class="hms-row"><button type="button" data-act="copy"></button>${btn('quit', '', 'home', 'common.menu')}</div></div>
</div></div>
<div class="hms-screen hms-over" data-screen="lobby" role="dialog" aria-modal="true" data-l="lobby.title" hidden><div class="hms-card">
  <h2 data-t="lobby.title"></h2><div class="hms-pair">${crest(0)}<span data-name="0"></span><i>–</i><span data-name="1"></span>${crest(1)}</div>
  <div class="hms-hallrow">${btn('hallBefore', 'side round', 'play', 'lobby.before', true)}<b><span data-r="hall"></span><small data-r="land"></small></b>${btn('hallAfter', 'side round', 'play', 'lobby.after', true)}</div>
  <p data-r="wait" data-t="lobby.wait"></p>
  <div class="hms-row">${btn('kick', 'go', 'whistle', 'world.play')}${btn('quit', 'side', 'home', 'common.menu')}</div>
</div></div>`;

export function createLinkUi(screens, show, onCode) {
  const { link, lobby } = screens;
  const ref = (name, from = link) => from.querySelector(`[data-r="${name}"]`), act = (name, from = link) => from.querySelector(`[data-act="${name}"]`);
  const video = link.querySelector('video'), paste = ref('paste');
  let step = null, warning = '', copied = false, room = null;

  function render() {
    paste.placeholder = t('link.paste');
    act('copy').textContent = t(copied ? 'link.copied' : 'link.copy');
    ref('text').textContent = step ? t(step.text) : '';
    ref('warn').textContent = warning ? t(warning) : '';
    if (!room) return;
    ref('hall', lobby).textContent = t(`hall.${room.hall}`); ref('land', lobby).textContent = t(`country.${room.hall}`);
  }
  paste.addEventListener('input', () => { if (paste.value.trim()) onCode(paste.value); });

  return {
    video,
    render,
    // One step on the way to the other phone. text, warn = keys. qr = ready SVG from net/qr.js
    link({ text = 'link.intro', warn = '', qr = '', camera = false, pick = false, answer = false, copy = false, paste: field = false }) {
      step = { text }; warning = warn; copied = false; paste.value = '';
      ref('qr').innerHTML = qr; ref('qr').hidden = !qr; video.hidden = !camera; ref('pic').hidden = !qr && !camera;
      ref('title').hidden = !!qr || camera; ref('pick').hidden = !pick; act('answer').hidden = !answer; act('copy').hidden = !copy; paste.hidden = !field;
      render();
      if (link.hidden) show('link');
    },
    warn(key) { if (warning !== key) { warning = key; render(); } },
    copied() { copied = true; render(); },
    // hall = country id. choice: more than one hall is open
    lobby({ hall, host, choice }) {
      room = { hall };
      for (const a of ['hallBefore', 'hallAfter']) act(a, lobby).hidden = !host || !choice;
      act('kick', lobby).hidden = !host; ref('wait', lobby).hidden = host;
      render();
      if (lobby.hidden) show('lobby');
    },
  };
}
