import { createView } from '../../src/view/index.js';
import { TEAMS } from '../../src/shared/teams.js';
import { STATES } from './states.js';

const canvas = document.getElementById('c'), q = new URLSearchParams(location.search);
const view = createView(canvas, { teams: [TEAMS.blitz, TEAMS.germany] });
let state = null, frozen = q.has('test');
function show(name) { view.setMode(name === 'menu' ? 'menu' : 'match'); state = STATES[name](); }
const resize = () => view.resize(innerWidth, innerHeight);
addEventListener('resize', resize); resize();
document.getElementById('s').innerHTML = frozen ? '' : Object.keys(STATES).map((k) => `<a href="#${k}">${k}</a>`).join('');
addEventListener('hashchange', () => show(location.hash.slice(1)));
show(location.hash.slice(1) || 'attack');
window.dev = { view, show, get state() { return state; }, frames(n, dt = 1 / 60, each) { for (let i = 0; i < n; i++) { if (each) each(state, i); view.render(state, dt); } } };
let t = performance.now();
function loop(now) { if (!frozen) { view.render(state, (now - t) / 1000); requestAnimationFrame(loop); } t = now; }
requestAnimationFrame(loop);
