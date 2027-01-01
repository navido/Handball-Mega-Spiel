// Ball with shadow and trail, soft shadows under the players, sparks and dust, confetti. The numbers of the hits are in impact.js.
import * as THREE from 'three';
import { canvasTexture, linear, num } from './geo.js';
import { createSparks, walkTrail } from './impact.js';
import { glossy } from './paint.js';
import { MIRROR } from './post.js';

export const BALL_SIZE = 0.155; // larger than the real 0.1, so it is easy to see on a phone
const M = new THREE.Matrix4(), LONG = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), AX = new THREE.Vector3();
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const PLACES = 20, POINTS = 16; // old places of the ball, points of the trail
const WARM = '#ffc21f';

// For see-through effects: the picture mixes as usual, but the alpha channel stays as it is. It holds the mark of the players, see post.js.
const veil = (vertexShader, fragmentShader, uniforms = {}) => new THREE.ShaderMaterial({
  vertexShader, fragmentShader, uniforms, side: THREE.DoubleSide, transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
});

// A band behind the ball that always faces the camera. White in the middle, coloured at the rim, thin and faint at the end.
function createTrail(scene) {
  const g = new THREE.BufferGeometry(), at = new Float32Array(POINTS * 6), dir = new Float32Array(POINTS * 6), rim = new Float32Array(POINTS * 4), idx = [];
  for (let i = 0; i < POINTS; i++) {
    rim.set([-1, i / (POINTS - 1), 1, i / (POINTS - 1)], i * 4);
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  }
  const A = new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage), D = new THREE.BufferAttribute(dir, 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', A); g.setAttribute('dir', D); g.setAttribute('rim', new THREE.BufferAttribute(rim, 2)); g.setIndex(idx);
  const uniforms = { uColor: { value: new THREE.Color(WARM) }, uPower: { value: 0 } }; // screen colours
  const mesh = new THREE.Mesh(g, veil(`
    attribute vec3 dir; attribute vec2 rim; varying vec2 vRim; varying float vSeen;
    void main() {
      vec4 eye = modelViewMatrix * vec4(position, 1.);
      vec3 across = cross((modelViewMatrix * vec4(dir, 0.)).xyz, normalize(eye.xyz)); float l = length(across);
      vRim = rim; vSeen = smoothstep(.04, .2, l); // seen from the end a band has no shape
      eye.xyz += across / max(l, .001) * rim.x * ${BALL_SIZE.toFixed(3)} * pow(1. - rim.y, .7);
      eye.xyz *= 1. + .18 / max(-eye.z, 1.); // behind the ball, so the ball stays clear
      gl_Position = projectionMatrix * eye;
    }`, `
    uniform vec3 uColor; uniform float uPower; varying vec2 vRim; varying float vSeen;
    void main() {
      float side = abs(vRim.x), core = 1. - smoothstep(.1, .75, side);
      vec3 col = mix(uColor, vec3(1., .98, .86), core * (1. - vRim.y * .6));
      gl_FragColor = vec4(col, (1. - smoothstep(.55, 1., side)) * (1. - vRim.y) * uPower * vSeen);
    }`, uniforms));
  mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.visible = false; scene.add(mesh);
  const path = new Float32Array(PLACES * 3), line = new Float32Array(POINTS * 3), warm = new THREE.Color(WARM);
  return {
    head: new THREE.Vector3(1, 0, 0), // direction of the flight
    reset(p) { for (let i = 0; i < PLACES; i++) p.toArray(path, i * 3); },
    tint(color) { uniforms.uColor.value.set(color || WARM); if (color) uniforms.uColor.value.lerp(warm, 0.4); },
    update(p, length, power) {
      mesh.visible = false;
      if (power > 0.02 && walkTrail(path, PLACES, p.x, p.y, p.z, length, line, POINTS) > 0.08) {
        for (let i = 0; i < POINTS; i++) {
          const a = Math.max(0, i - 1) * 3, b = Math.min(POINTS - 1, i + 1) * 3;
          AX.set(line[a] - line[b], line[a + 1] - line[b + 1], line[a + 2] - line[b + 2]).normalize();
          if (!i) this.head.copy(AX);
          for (let s = 0; s < 2; s++) {
            const k = i * 6 + s * 3;
            at[k] = line[i * 3]; at[k + 1] = line[i * 3 + 1]; at[k + 2] = line[i * 3 + 2]; AX.toArray(dir, k);
          }
        }
        A.needsUpdate = D.needsUpdate = true; uniforms.uPower.value = power; mesh.visible = true;
      }
      // a new place every few centimetres
      if (Math.hypot(p.x - path[0], p.y - path[1], p.z - path[2]) > 0.17) { path.copyWithin(3, 0, (PLACES - 1) * 3); p.toArray(path, 0); }
    },
  };
}

// Round soft shadow. core = part of the radius that is fully dark.
const blob = (core) => canvasTexture(64, 64, (g) => {
  const r = g.createRadialGradient(32, 32, 32 * core * 0.4, 32, 32, 32);
  r.addColorStop(0, 'rgba(12,16,40,1)'); r.addColorStop(core, 'rgba(12,16,40,.75)'); r.addColorStop(1, 'rgba(12,16,40,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
});

export function createBall(scene) {
  const tex = canvasTexture(128, 64, (g) => {
    g.fillStyle = '#ffe23d'; g.fillRect(0, 0, 128, 64);
    g.fillStyle = '#2446c8';
    for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(16 + i * 32, 32 + (i % 2 ? 9 : -9), 8, 11, 0, 0, 7); g.fill(); }
    g.fillRect(0, 0, 128, 7); g.fillRect(0, 57, 128, 7);
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_SIZE, 16, 11), glossy(new THREE.MeshLambertMaterial({ map: tex, emissive: '#241c04' })));
  ball.layers.enable(MIRROR); ball.castShadow = true; ball.frustumCulled = false; scene.add(ball);
  const mat = (color, opacity) => new THREE.MeshBasicMaterial({ color: linear(color), transparent: true, opacity, depthWrite: false });
  const soft = mat('#ffffff', 0.55); soft.map = blob(0.35);
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1), soft), edge = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.2, 24), mat('#ffffff', 0.85));
  for (const m of [spot, edge]) { m.quaternion.copy(FLAT); m.position.y = 0.025; m.renderOrder = 4; m.frustumCulled = false; scene.add(m); }
  const trail = createTrail(scene), spin = new THREE.Quaternion();
  ball.matrixAutoUpdate = false; // the stretch lies along the flight, not along the axes of the turning ball
  let heat = 0, stretch = 0, was = '';
  return {
    mesh: ball,
    shine(k) { ball.material.color.setScalar(1 + k * 7); }, // k = 1: bright in the dark hall of the coin toss
    tint: trail.tint, // colour of the trail, null = warm yellow
    // pace = speed in the game, metres per second
    update(pos, vx, vz, mode, dt, pace = 0) {
      const jump = Math.abs(pos.x - ball.position.x) > 4;
      ball.position.copy(pos);
      const v = Math.hypot(vx, vz);
      if (v > 0.3) { AX.set(vz / v, 0, -vx / v); spin.setFromAxisAngle(AX, Math.min(v * dt / 0.3, 0.6)); ball.quaternion.premultiply(spin); }
      const h = Math.max(0, pos.y - BALL_SIZE), s = BALL_SIZE * (1 + Math.min(h, 3) * 0.28);
      spot.position.x = edge.position.x = pos.x; spot.position.z = edge.position.z = pos.z;
      spot.scale.setScalar(s); edge.scale.setScalar(s); spot.material.opacity = 0.75 - Math.min(h, 3) * 0.1;
      edge.visible = mode !== 'held';
      const fast = Math.min(1, pace / 21);
      heat = mode === 'shot' ? 1 : mode === 'pass' ? Math.max(0.45, heat - dt * 5) : Math.max(0, heat - dt * 6);
      if (jump || (mode !== was && (mode === 'shot' || mode === 'pass'))) trail.reset(pos); // it starts at the hand
      was = mode;
      trail.update(pos, (0.8 + 2.4 * fast) * heat, heat * (0.6 + 0.35 * fast));
      stretch += ((mode === 'shot' ? 0.3 * fast : 0) - stretch) * (1 - Math.exp(-dt * 22));
      // long along d, a little thinner across it
      const d = trail.head, thin = 1 / Math.sqrt(1 + stretch), q = 1 + stretch - thin;
      LONG.set(thin + q * d.x * d.x, q * d.x * d.y, q * d.x * d.z, 0, q * d.x * d.y, thin + q * d.y * d.y, q * d.y * d.z, 0, q * d.x * d.z, q * d.y * d.z, thin + q * d.z * d.z, 0, 0, 0, 0, 1);
      ball.matrix.multiplyMatrices(LONG, M.makeRotationFromQuaternion(ball.quaternion)).setPosition(pos);
      ball.matrixWorldNeedsUpdate = true;
    },
  };
}

export function createShadows(scene, count) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: blob(0.5), transparent: true, opacity: 0.5, depthWrite: false }), count);
  m.frustumCulled = false; m.renderOrder = 1; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m);
  return {
    set(i, x, z, y) { const s = 1 / (1 + Math.max(0, y) * 0.5); M.compose(P.set(x, 0.012, z), FLAT, S.set(s, s, s)); m.setMatrixAt(i, M); },
    done() { m.instanceMatrix.needsUpdate = true; },
    strength(v) { m.material.opacity = v; },
  };
}

// Star and sparks at the contact point, dust on the floor. One draw call, and none while nothing flies.
export function createImpacts(scene) {
  const sparks = createSparks(80), g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const parts = [['aAt', sparks.at, 4], ['aLook', sparks.look, 4], ['aKind', sparks.kind, 2]].map(([name, list, n]) => {
    const a = new THREE.InstancedBufferAttribute(list, n).setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a;
  });
  const mesh = new THREE.Mesh(g, veil(`
    attribute vec4 aAt; attribute vec4 aLook; attribute vec2 aKind; varying vec2 vAt; varying vec4 vLook; varying float vKind;
    void main() {
      vAt = position.xy; vLook = aLook; vKind = aKind.x;
      vec4 eye = modelViewMatrix * vec4(aAt.xyz, 1.); float c = cos(aKind.y), s = sin(aKind.y);
      eye.xyz *= 1. - (aKind.x < .5 ? .3 : aKind.x > 2.5 ? 0. : .7) / max(-eye.z, 2.); // closer to the camera, so neither the body nor the floor cuts it
      eye.xy += vec2(c * position.x - s * position.y, s * position.x + c * position.y) * aAt.w;
      gl_Position = projectionMatrix * eye;
    }`, `
    varying vec2 vAt; varying vec4 vLook; varying float vKind;
    void main() {
      float r = length(vAt), a; vec3 col = vLook.rgb;
      if (vKind < .5) a = 1. - smoothstep(.1, 1., r); // dust
      else if (vKind < 1.5) { // comic star with eight points. The middle is thin, so the ball stays visible
        float edge = mix(.45, 1., pow(abs(cos(atan(vAt.y, vAt.x + .0001) * 4.)), 3.));
        a = (1. - smoothstep(edge * .82, edge, r)) * mix(.25, 1., smoothstep(.12, .34, r));
        col = mix(vec3(1.), col, smoothstep(.3, .8, r / edge));
      } else if (vKind < 2.5) a = 1. - smoothstep(.6, 1., abs(vAt.x) + abs(vAt.y)); // spark
      else { a = 1. - smoothstep(.45, 1., r); col = mix(vec3(1., .93, .45), col, smoothstep(.0, .65, r + (1. - vLook.a) * .5)); } // flame: yellow inside, red when it ends
      gl_FragColor = vec4(col, a * vLook.a);
    }`));
  mesh.frustumCulled = false; mesh.renderOrder = 10; mesh.visible = false; scene.add(mesh);
  const colors = [new THREE.Color('#ffd83a'), new THREE.Color('#ffffff'), new THREE.Color()], dust = new THREE.Color('#fff3df'), fire = [new THREE.Color('#ff7a1a'), new THREE.Color('#ff3d12'), new THREE.Color('#ffb01f')];
  let due = 0, lit = 0;
  return {
    hit(x, y, z, power, color, few) { colors[2].set(color); sparks.hit(x, y, z, power, few ? 5 : 12, colors); },
    // the burning ball: about 75 flames per second, on slow devices 30
    flame(p, dt, few) { for (due = Math.min(4, due + dt * (few ? 30 : 75)); due >= 1; due--) sparks.flame(p.x, p.y, p.z, fire[lit++ % 3]); },
    dust(x, z, power, few) { sparks.dust(x, z, power, few ? 3 : 5, dust); },
    update(dt) {
      const n = sparks.update(dt);
      mesh.visible = n > 0; g.instanceCount = n;
      if (n) for (let i = 0; i < 3; i++) parts[i].needsUpdate = true;
    },
  };
}

export function createConfetti(scene) {
  const N = 380;
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N);
  m.frustumCulled = false; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m);
  const p = new Float32Array(N * 3), v = new Float32Array(N * 3), a = new Float32Array(N * 2), form = new Float32Array(N * 3); // form: width, height, wait
  for (let i = 0; i < N; i++) m.setColorAt(i, linear('#ffffff'));
  let life = 0, clock = 0;
  return {
    clear() { life = 0; m.visible = false; }, // a replay starts before the goal
    burst(x, z, colors, few) {
      const c = colors.map(linear);
      m.count = few ? 180 : N; clock = 0;
      for (let i = 0; i < m.count; i++) {
        const s = i % 2 ? 1 : -1, r = Math.random;
        p[i * 3] = x; p[i * 3 + 1] = 1.6 + r() * 0.6; p[i * 3 + 2] = z + s * 2.4;
        v[i * 3] = -Math.sign(x) * (r() * 4 - 0.5); v[i * 3 + 1] = 3 + r() * 4.6; v[i * 3 + 2] = -s * (r() * 4.4 - 0.9);
        a[i * 2] = r() * 7; a[i * 2 + 1] = 3 + r() * 7;
        const long = i % 5 === 0, size = 0.75 + r() * 0.5; // scraps and some streamers, in three shots
        form[i * 3] = long ? 0.45 : size; form[i * 3 + 1] = long ? 2.1 : size; form[i * 3 + 2] = (i % 3) * 0.17;
        m.setColorAt(i, c[i % c.length]);
      }
      m.instanceColor.needsUpdate = true; life = 4.2; m.visible = true;
    },
    update(dt) {
      if (life <= 0) return;
      life -= dt; clock += dt; if (life <= 0) { m.visible = false; return; }
      const drag = Math.exp(-dt * 1.3), s = Math.min(1, life);
      for (let i = 0; i < m.count; i++) {
        const k = i * 3;
        if (clock < form[k + 2]) { m.setMatrixAt(i, M.makeScale(0, 0, 0)); continue; }
        v[k] *= drag; v[k + 2] *= drag; v[k + 1] = Math.max(-1.7, v[k + 1] - dt * 7);
        if (p[k + 1] > 0.03) { p[k] += (v[k] + Math.sin(a[i * 2] * 0.6 + i) * 0.5) * dt; p[k + 1] = Math.max(0.03, p[k + 1] + v[k + 1] * dt); p[k + 2] += v[k + 2] * dt; a[i * 2] += a[i * 2 + 1] * dt; }
        AX.set(Math.sin(i), 0.4, Math.cos(i)).normalize();
        M.compose(P.set(p[k], p[k + 1], p[k + 2]), Q.setFromAxisAngle(AX, a[i * 2]), S.set(s * form[k], s * form[k + 1], s)); m.setMatrixAt(i, M);
      }
      m.instanceMatrix.needsUpdate = true;
    },
  };
}
