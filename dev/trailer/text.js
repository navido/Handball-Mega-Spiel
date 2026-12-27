// Words as solid objects in the hall. They get the light of the lamps, throw shadows, are mirrored by the floor, and players stand in front of them.
// They carry the mark of the players (polish.js), so the look "sticker" cuts them out as well.
import * as THREE from 'three';
import { mark } from '../../src/view/paint.js';
import { MIRROR } from '../../src/view/post.js';
import { linear } from '../../src/view/geo.js';
import { CINE } from './lens.js';
import GLYPHS from './glyphs.json'; // outlines of Bowlby One (SIL Open Font License 1.1, Vernon Adams), height of a capital = 1

const shapes = new Map();
function shapesOf(c) {
  if (!shapes.has(c)) {
    const path = new THREE.ShapePath();
    for (const [k, ...n] of GLYPHS[c].p) { if (k === 'M') path.moveTo(...n); else if (k === 'L') path.lineTo(...n); else if (k === 'Q') path.quadraticCurveTo(...n); else if (k === 'C') path.bezierCurveTo(...n); }
    // the outer line of a letter is the one that nobody contains, whatever its direction
    const lines = path.subPaths.map((s) => s.getPoints(10)).filter((p) => p.length > 2), inside = (a, b) => { let q = false; const [p] = a; for (let i = 0, j = b.length - 1; i < b.length; j = i++) if ((b[i].y > p.y) !== (b[j].y > p.y) && p.x < (b[j].x - b[i].x) * (p.y - b[i].y) / (b[j].y - b[i].y) + b[i].x) q = !q; return q; };
    const outer = lines.filter((a) => !lines.some((b) => b !== a && inside(a, b)));
    shapes.set(c, outer.map((o) => { const s = new THREE.Shape(o); s.holes = lines.filter((h) => h !== o && inside(h, o)).map((h) => new THREE.Path(h)); return s; }));
  }
  return shapes.get(c);
}

const VERT = `varying vec3 vN, vV, vAt;
  void main() { vAt = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
const FRAG = `uniform vec3 uColor, uRimA, uRimB, uRimAC, uRimBC; uniform float uKey, uMark, uGlow, uSweep, uFlash; varying vec3 vN, vV, vAt;
  void main() {
    vec3 n = normalize(vN), v = normalize(vV); if (dot(n, v) < 0.) n = -n;
    float edge = 1. - max(dot(n, v), 0.), lamp = max(dot(n, normalize(vec3(-.45, .8, .6))), 0.);
    vec3 c = uColor * (uKey * (.42 + .75 * lamp) + uGlow);
    c += uRimAC * max(dot(n, uRimA), 0.) * (uColor * .35 + .1) * .55 + uRimBC * max(dot(n, uRimB), 0.) * (uColor * .35 + .1) * .55;
    c += uKey * pow(max(dot(n, normalize(vec3(-.3, .75, .9))), 0.), 40.) * .5;
    float s = vAt.x + vAt.y * .45 - uSweep; c += vec3(1., .95, .82) * exp(-s * s * 26.) * 1.1; // a light that runs over the word
    c = mix(c, vec3(1.), uFlash);
    float top = max(c.r, max(c.g, c.b)); if (top > .8) c *= (.8 + .2 * (1. - exp((.8 - top) * 5.))) / top;
    gl_FragColor = vec4(c, 1.);
    #include <encodings_fragment>
    gl_FragColor.a = 1. - uMark;
  }`;

// o: size = height of a capital in metres, deep, gap, face and side colours, at, turn = rotation about y (-PI/2 = readable for a camera that looks to +x)
// -> group with letters[]: every letter turns about its own centre. rest = its place in the word.
export function word(text, { size = 0.5, deep = 0.32, gap = 0.02, face = '#ffffff', side = '#ff7a1a', at = [0, 0, 0], turn = -Math.PI / 2, colors = null, skip = null } = {}) {
  const group = new THREE.Group(), letters = [];
  const own = () => ({ uMark: mark, ...CINE.rim, uGlow: { value: 0 }, uSweep: { value: -99 }, uFlash: { value: 0 } });
  let x = 0; const all = [];
  for (const c of text) {
    if (c === ' ') { x += 0.42; continue; }
    if (c === skip?.char) { all.push(null); x += skip.width; continue; }
    const g = new THREE.ExtrudeGeometry(shapesOf(c), { depth: deep, curveSegments: 10, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.022, bevelOffset: -0.01, bevelSegments: 4 });
    g.computeBoundingBox(); const b = g.boundingBox, w = b.max.x - b.min.x, cx = (b.max.x + b.min.x) / 2;
    g.translate(-cx, -0.5, -deep / 2);
    const u = own(), paint = (color) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...u, uColor: { value: linear(color) } }, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, [paint(colors?.[letters.length] || face), paint(side)]);
    mesh.castShadow = true; mesh.layers.enable(MIRROR); mesh.frustumCulled = false;
    const l = { mesh, u, rest: new THREE.Vector3(x + w / 2, 0.5, 0), char: c, width: w }; letters.push(l); all.push(l); x += w + gap; group.add(mesh);
  }
  x -= gap;
  for (const l of letters) { l.rest.x -= x / 2; l.mesh.position.copy(l.rest); }
  group.scale.setScalar(size); group.position.set(...at); group.rotation.y = turn;
  return { group, letters, width: x * size,
    // fn(letter, i) -> { x, y, z, rx, ry, rz, s, sx, sy, glow, sweep, flash, on } relative to the place in the word, in heights of a capital
    pose(fn) { letters.forEach((l, i) => { const p = fn(l, i) || {}, m = l.mesh, s = p.s ?? 1; m.visible = p.on !== false && s > 0.001; m.position.set(l.rest.x + (p.x || 0), l.rest.y + (p.y || 0), p.z || 0); m.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0); m.scale.set(s * (p.sx ?? 1), s * (p.sy ?? 1), s); l.u.uGlow.value = p.glow || 0; l.u.uSweep.value = p.sweep ?? -99; l.u.uFlash.value = p.flash || 0; }); } };
}
