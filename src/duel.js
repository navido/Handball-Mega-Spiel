// Two phones: finds the other phone with two QR codes, then carries the messages of a duel. main.js decides what they do.
//   invite: show code 1 -> scan code 2.   join: scan code 1 -> show code 2.
// Messages: hi (version, team), start (hall, s), s = picture, e = events, c = command, pause, resume, next (s), again, lobby (hall), bye
import { VERSION } from './shared/version.js';
import { createLink, linkProblem } from './net/link.js';
import { openCamera, qrSvg } from './net/qr.js';

// ui = the part of the ui with link(), warn(), copied() and video. onHello(team), onMessage(data), onLost()
export function createDuel({ ui, getTeam, onHello, onMessage, onLost }) {
  let link = null, camera = null, role = null, code = '', step = '', met = false, busy = false, counter = { n: 0 };
  let ticket = 0; // a new number for every try. Whoever waited for something checks it

  function closeCamera() { camera?.close(); camera = null; }
  function close() {
    ticket++; closeCamera(); step = ''; role = null; met = false;
    const old = link;
    link = null;
    if (old) { old.send({ t: 'bye' }); old.close(); }
  }
  function fail(warn) { close(); onLost(); ui.link({ warn, pick: true }); }

  function connect(as) {
    close();
    if (linkProblem()) { ui.link({ text: linkProblem() }); return null; }
    const mine = createLink({
      onOpen() { if (link !== mine) return; closeCamera(); step = ''; mine.send({ t: 'hi', v: VERSION, team: getTeam() }); },
      onClose(was) { if (link === mine) fail(was ? 'link.lost' : 'link.failed'); },
      onMessage(d) {
        if (link !== mine) return;
        if (d.t === 'bye') fail('link.lost');
        else if (d.t !== 'hi') { if (met) onMessage(d); } else if (d.v !== VERSION) fail('link.version');
        else if (!met) { met = true; onHello(d.team); }
      },
    });
    link = mine; role = as; counter = { n: 0 };
    return mine;
  }

  async function scan(text, next) {
    const now = ticket;
    step = next;
    ui.link({ text, camera: true, paste: true });
    const opened = camera || await openCamera(ui.video);
    if (now !== ticket || step !== next) { opened?.close(); return; }
    camera = opened;
    if (!camera) { ui.link({ text, warn: 'link.noCamera', paste: true }); return; }
    camera.read(take);
  }
  async function host() {
    const l = connect('host');
    if (!l) return;
    const now = ticket;
    ui.link({ text: 'link.wait' });
    const opened = await openCamera(ui.video); // asked first: with the permission the code holds real addresses
    if (now !== ticket) { opened?.close(); return; }
    camera = opened;
    try { code = await l.invite(); } catch { if (now === ticket) ui.link({ text: 'link.none' }); return; }
    if (now !== ticket) return;
    // On a normal web address the code is a link, so the camera app of the other phone can open it too.
    const text = location.protocol === 'https:' ? `${location.origin}${location.pathname}#${code}` : code;
    ui.link({ text: 'link.show1', qr: qrSvg(text), answer: true, copy: true });
  }
  async function join(given) {
    const l = connect('guest');
    if (!l) return;
    await scan('link.scan1', 'join');
    if (given && link === l) take(given);
  }
  // A code from the camera or from the text field.
  async function take(text) {
    if (busy || !link) return;
    busy = true;
    const l = link, now = ticket;
    try {
      if (step === 'join') {
        const answer = await l.join(text);
        if (now !== ticket) return;
        if (!answer) { ui.warn('link.bad'); return; }
        step = ''; closeCamera(); code = answer;
        ui.link({ text: 'link.show2', qr: qrSvg(answer), copy: true });
      } else if (step === 'answer') {
        const ok = await l.accept(text);
        if (now !== ticket) return;
        if (!ok) { ui.warn('link.bad'); return; }
        step = ''; closeCamera();
        if (!met) ui.link({ text: 'link.wait' });
        setTimeout(() => { if (link === l && !l.open) l.close(); }, 20000);
      }
    } catch { if (now === ticket) ui.warn('link.bad'); } finally { busy = false; }
  }

  return {
    open() { close(); const text = linkProblem(); ui.link(text ? { text } : { pick: true }); },
    host, join, take, close,
    answer: () => scan('link.scan2', 'answer'),
    async copy() { try { await navigator.clipboard.writeText(code); ui.copied(); } catch { /* not allowed */ } },
    send: (data) => link?.send(data),
    sendFast: (data) => link?.sendFast(data),
    get counter() { return counter; }, // see net/remote.js
    get role() { return role; }, // 'host' | 'guest' | null
    get code() { return code; },
  };
}
