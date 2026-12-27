// Bundles the film studio for the trailer. It uses the real view of the game and patches it only in the bundle:
// free camera, back light, finer shapes and a camera lens. src/ stays as it is.
//   node dev/trailer/build.mjs <out.html>
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here = dirname(fileURLToPath(import.meta.url)), view = join(here, '../../src/view');
const PATCH = {
  'camera.js': [
    ['      cam.updateMatrixWorld();\n    },', '      globalThis.CINE.aim(cam, focus);\n      cam.updateMatrixWorld();\n    },'],
  ],
  // round shapes and sharp prints in close-ups
  'geo.js': [
    ['return this.add(new THREE.SphereGeometry(r, w, h), o);', 'return this.add(new THREE.SphereGeometry(r, this.si ? w * 4 : w, this.si ? h * 4 : h), o);'],
    ['const col = linear(color), k = this.p.length / 3, n = rows.length,', 'if (this.si) seg *= 4; const col = linear(color), k = this.p.length / 3, n = rows.length,'],
    ['c.width = w; c.height = h;\n  draw(c.getContext(\'2d\'), w, h);', 'const k = draw.length ? Math.min(4, Math.floor(8192 / w)) : 1; c.width = w * k; c.height = h * k;\n  const g = c.getContext(\'2d\'); g.scale(k, k); draw(g, w, h);'],
    ['t.anisotropy = 4', 't.anisotropy = 16'],
  ],
  'figure.js': [['ax < 0.09 && y > 1.24', 'ax < 0.09 && y > 1.24 && y < 1.3'], ['new THREE.SphereGeometry(r, 14, 7,', 'new THREE.SphereGeometry(r, 56, 28,'], ['new THREE.TorusGeometry(0.058, 0.0125, 5, 9,', 'new THREE.TorusGeometry(0.058, 0.0125, 12, 30,']],
  'effects.js': [
    ['new THREE.SphereGeometry(BALL_SIZE, 16, 11), glossy(', 'new THREE.SphereGeometry(BALL_SIZE, 64, 44), globalThis.CINE.ball('],
    ["import { glossy } from './paint.js';", "import { glossy, mark } from './paint.js';\nglobalThis.CINE.ball = (m) => { glossy(m); const f = m.onBeforeCompile; m.onBeforeCompile = (s) => { f(s); s.uniforms.uMark = mark; s.uniforms.uLift = globalThis.CINE.lift; s.fragmentShader = 'uniform float uMark, uLift;\\n' + s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\\n vec3 c = gl_FragColor.rgb; if (uLift > 1.01) { c = max(c - vec3(.12, .1, 0.), 0.) * uLift; c = max(mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.5), 0.); c = min(c, 1.); } gl_FragColor = vec4(c, 1. - uMark);'); }; m.customProgramCacheKey = () => 'cineball'; return m; };"],
    ["edge.visible = mode !== 'held';", 'edge.visible = false; spot.visible = false;'],
  ],
  'index.js': [
    ['aerial ? 2048 : 1024', '4096'], ['sun.position.set(lx - 9, 17, -9);', 'sun.position.set(lx + CINE.sun[0], CINE.sun[1], CINE.sun[2]);'],
    ['const r = aerial ? 105 : 15;', 'const r = aerial ? 105 : 9;'],
    ['const lx = Math.round(rig.focus.x / 2) * 2; sun.target.position.set(lx, 0, 0);', 'const lx = rig.focus.x; sun.target.position.set(lx, 0, 0);'],
    ['return view;\n}', 'view.scene = scene; view.renderer = renderer; view.lights = { sun, fill }; view.getHall = () => hall; view.figures = figures; return view;\n}'],
  ],
  'show.js': [
    ['const wish = off ? 0 :', 'const wish = globalThis.CINE.beams !== null ? globalThis.CINE.beams :'], ['level = off ? 0 : Math.max(wish, level - dt / FADE);', 'level = wish;'],
    ['show.dim = dimOf(level);', 'show.dim = globalThis.CINE.dim;'],
    ['aim.value[i].set(-3 + (i >> 1) * 7 + Math.sin(t * 1.1 + i * 1.7) * 4, Math.sin(t * 1.4 + i * 2.1) * 6, 2.6)', 'aim.value[i].set(...globalThis.CINE.spots[i])'],
  ],
  'hall.js': [['fm.opacity = 0.7', 'fm.opacity = 1'], ['transparent: true, opacity: own ? 0.42 : 0.85, side: THREE.DoubleSide, depthWrite: false', 'alphaTest: 0.45, side: THREE.DoubleSide'], ['g.lineWidth = 4;', 'g.lineWidth = 2.6;'], ['cameraHeight < 11', 'true']],
  'polish.js': [
    ['Object.assign(s.uniforms, figureLight,', 'Object.assign(s.uniforms, globalThis.CINE.rim, figureLight,'],
    ['uniform float uMark; uniform vec3 uSun; uniform float uOwn;', 'uniform float uMark; uniform vec3 uSun; uniform float uOwn; uniform vec3 uRimA, uRimB, uRimAC, uRimBC; uniform float uKey;'],
    ['outgoingLight += lamp * edge * edge * edge * above * (.1 + diffuseColor.rgb * .5);', `outgoingLight *= uKey; outgoingLight += lamp * uKey * edge * edge * edge * above * (.1 + diffuseColor.rgb * .5);
  for (int i = 0; i < 2; i++) { vec3 L = i == 0 ? uRimA : uRimB, C = i == 0 ? uRimAC : uRimBC; float d = max(dot(eN, L), 0.); float r = smoothstep(.3, .85, edge); outgoingLight += C * d * (diffuseColor.rgb * (.35 + r) + .22 * r * r); }`],
  ],
  'joke.js': [],
  'post.js': [
    ['  const goal = { density', '  const lens = globalThis.CINE.lens(THREE, shader, mix, () => full); let fin = null;\n  const goal = { density'],
    ['pass(mix, null);', 'fin = fin || new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false }); pass(mix, fin); lens.set(fin.texture, w, h); pass(lens.material, null);'],
    ['full.samples = 4', 'full.samples = globalThis.CINE.msaa'],
    // no ink lines and no printed dots inside: the trailer has its own looks
    ['float lens = mix(', 'ink *= step(.5, aerial); float lens = mix('], ['dots * .13', 'dots * 0.'],
  ],
};
const plugin = { name: 'studio', setup(b) {
  b.onLoad({ filter: /src\/view\/[\w-]+\.js$/ }, ({ path }) => {
    let text = readFileSync(path, 'utf8');
    for (const [from, to] of (dirname(path) === view && PATCH[basename(path)]) || []) { if (!text.includes(from)) throw new Error(`${basename(path)}: not found: ${from}`); text = text.replace(from, () => to); }
    return { contents: text, loader: 'js' };
  });
} };
const r = await build({ entryPoints: [join(here, 'film.js')], bundle: true, write: false, format: 'iife', target: ['chrome120'], plugins: [plugin], define: { __VERSION__: '"film"', __SAMPLES__: '{}' } });
writeFileSync(process.argv[2], `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#000}canvas{display:block}</style><canvas id="c"></canvas><script>${r.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`);
