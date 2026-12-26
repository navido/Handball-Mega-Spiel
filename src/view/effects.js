// Ball with shadow and trail, soft shadows under the players, confetti.
import * as THREE from 'three';
import { canvasTexture, linear } from './geo.js';
import { MIRRORED } from './mirror.js';
import { polishFigure } from './polish.js';

export const BALL_SIZE = 0.155; // larger than the real 0.1, so it is easy to see on a phone
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), AX = new THREE.Vector3();
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const TRAIL = 12;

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
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_SIZE, 16, 11), polishFigure(new THREE.MeshLambertMaterial({ map: tex, emissive: '#241c04' }), 0.9));
  ball.layers.enable(MIRRORED); ball.castShadow = true; ball.frustumCulled = false; scene.add(ball);
  const mat = (color, opacity) => new THREE.MeshBasicMaterial({ color: linear(color), transparent: true, opacity, depthWrite: false, fog: false, toneMapped: false });
  const soft = mat('#ffffff', 0.55); soft.map = blob(0.35);
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1), soft), edge = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.2, 24), mat('#ffffff', 0.85));
  for (const m of [spot, edge]) { m.quaternion.copy(FLAT); m.position.y = 0.025; m.renderOrder = 4; m.frustumCulled = false; scene.add(m); }
  const trail = new THREE.InstancedMesh(new THREE.SphereGeometry(BALL_SIZE, 8, 6), mat('#fff3a8', 0.4), TRAIL);
  trail.frustumCulled = false; trail.renderOrder = 5; trail.visible = false; trail.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(trail);
  const past = new Float32Array(TRAIL * 3), spin = new THREE.Quaternion();
  let heat = 0, clock = 0;
  return {
    mesh: ball,
    update(pos, vx, vz, mode, dt) {
      const jump = Math.abs(pos.x - ball.position.x) > 4;
      ball.position.copy(pos);
      const v = Math.hypot(vx, vz);
      if (v > 0.3) { AX.set(vz / v, 0, -vx / v); spin.setFromAxisAngle(AX, Math.min(v * dt / 0.3, 0.6)); ball.quaternion.premultiply(spin); }
      const h = Math.max(0, pos.y - BALL_SIZE), s = BALL_SIZE * (1 + Math.min(h, 3) * 0.28);
      spot.position.x = edge.position.x = pos.x; spot.position.z = edge.position.z = pos.z;
      spot.scale.setScalar(s); edge.scale.setScalar(s); spot.material.opacity = 0.75 - Math.min(h, 3) * 0.1;
      edge.visible = mode !== 'held';
      // trail: stored about every 1/60 s
      heat = mode === 'shot' ? 1 : mode === 'pass' ? Math.max(0.45, heat - dt * 5) : Math.max(0, heat - dt * 6);
      clock += dt;
      if (jump) { for (let i = 0; i < TRAIL; i++) pos.toArray(past, i * 3); }
      if (clock > 1 / 70) { clock = 0; past.copyWithin(3, 0, (TRAIL - 1) * 3); pos.toArray(past, 0); }
      trail.visible = heat > 0.02;
      if (!trail.visible) return;
      for (let i = 0; i < TRAIL; i++) {
        const q = heat * (1 - (i + 1) / (TRAIL + 1)) * 0.95;
        M.makeScale(q, q, q); M.setPosition(past[i * 3], past[i * 3 + 1], past[i * 3 + 2]); trail.setMatrixAt(i, M);
      }
      trail.instanceMatrix.needsUpdate = true;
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

export function createConfetti(scene) {
  const N = 220;
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), N);
  m.frustumCulled = false; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m);
  const p = new Float32Array(N * 3), v = new Float32Array(N * 3), a = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) m.setColorAt(i, linear('#ffffff'));
  let life = 0;
  return {
    burst(x, z, colors) {
      const c = colors.map(linear);
      for (let i = 0; i < N; i++) {
        const s = i % 2 ? 1 : -1, r = Math.random;
        p[i * 3] = x; p[i * 3 + 1] = 1.6 + r() * 0.6; p[i * 3 + 2] = z + s * 2.4;
        v[i * 3] = -Math.sign(x) * (r() * 4 - 0.5); v[i * 3 + 1] = 3 + r() * 4.6; v[i * 3 + 2] = -s * (r() * 4.4 - 0.9);
        a[i * 2] = r() * 7; a[i * 2 + 1] = 3 + r() * 7; m.setColorAt(i, c[i % c.length]);
      }
      m.instanceColor.needsUpdate = true; life = 4.2; m.visible = true;
    },
    update(dt) {
      if (life <= 0) return;
      life -= dt; if (life <= 0) { m.visible = false; return; }
      const drag = Math.exp(-dt * 1.3), s = Math.min(1, life);
      for (let i = 0; i < N; i++) {
        const k = i * 3;
        v[k] *= drag; v[k + 2] *= drag; v[k + 1] = Math.max(-1.7, v[k + 1] - dt * 7);
        if (p[k + 1] > 0.03) { p[k] += v[k] * dt; p[k + 1] = Math.max(0.03, p[k + 1] + v[k + 1] * dt); p[k + 2] += v[k + 2] * dt; a[i * 2] += a[i * 2 + 1] * dt; }
        AX.set(Math.sin(i), 0.4, Math.cos(i)).normalize();
        M.compose(P.set(p[k], p[k + 1], p[k + 2]), Q.setFromAxisAngle(AX, a[i * 2]), S.set(s, s, s)); m.setMatrixAt(i, M);
      }
      m.instanceMatrix.needsUpdate = true;
    },
  };
}
