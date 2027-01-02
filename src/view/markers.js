// Rings, arrows, shot target, aim help and the star of the running lesson.
import * as THREE from 'three';
import { AWAY, GOAL, HOME } from '../shared/constants.js';
import { Builder, clamp, linear, num } from './geo.js';

const GREEN = '#25e06b', RISK = '#ff5a3c', YELLOW = '#ffe11a';

function ringGeometry(r0, r1, dashes = 0, fill = 0.62) {
  const b = new Builder(), n = dashes || 1, steps = Math.max(3, Math.round(36 / n));
  for (let d = 0; d < n; d++) {
    const pts = [], a0 = d / n * Math.PI * 2, a1 = a0 + Math.PI * 2 / n * (dashes ? fill : 1), m = (r0 + r1) / 2;
    for (let i = 0; i <= steps; i++) { const a = a0 + (a1 - a0) * i / steps; pts.push([Math.cos(a) * m, Math.sin(a) * m]); }
    b.line(pts, r1 - r0);
  }
  return b.build();
}

// flat arrow in the x/y plane pointing down; the tip is at 0
function arrowShape(w, h) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(w, h * 0.55); s.lineTo(w * 0.42, h * 0.55); s.lineTo(w * 0.42, h); s.lineTo(-w * 0.42, h); s.lineTo(-w * 0.42, h * 0.55); s.lineTo(-w, h * 0.55);
  return s;
}

export function createMarkers(scene) {
  const group = new THREE.Group(); scene.add(group);
  const flat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color: linear(color), transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
  const floor = (geometry, color, order = 2, opacity = 1) => {
    const m = new THREE.Mesh(geometry, flat(color, opacity)); m.renderOrder = order; m.position.y = 0.02; m.frustumCulled = false; m.visible = false; group.add(m); return m;
  };
  // dark edge and arrow in one shape = one draw call. The edge comes first, so the arrow lies on top of it
  const upright = (w, h, color) => {
    const edge = 0.06, p = [], c = [], index = [];
    for (const [shape, y, z, paint] of [[arrowShape(w + edge * 1.6, h + edge * 2.6), -edge * 1.5, -0.01, linear('#12224a')], [arrowShape(w, h), 0, 0, linear(color)]]) {
      const g = new THREE.ShapeGeometry(shape), at = g.attributes.position, k = p.length / 3;
      for (let i = 0; i < at.count; i++) { p.push(at.getX(i), at.getY(i) + y, z); c.push(paint.r, paint.g, paint.b); }
      for (const i of g.index.array) index.push(k + i);
      g.dispose();
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(index);
    const m = new THREE.Mesh(g, flat('#ffffff')); m.material.vertexColors = true; m.material.depthTest = false; m.renderOrder = 9;
    m.rotation.y = -Math.PI / 2; m.visible = false; group.add(m); return m;
  };

  const carrier = floor(ringGeometry(0.5, 0.72), YELLOW, 3);
  const carrierGlow = floor(new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2), YELLOW, 2, 0.35);
  const defender = floor(ringGeometry(0.5, 0.72), YELLOW, 3);
  const defenderSpin = floor(ringGeometry(0.8, 0.93, 4, 0.5), '#ffffff', 3);
  const defenderArrow = upright(0.3, 0.52, YELLOW);
  const enemy = floor(ringGeometry(0.46, 0.62, 3, 0.7), '#ff3b52', 3);

  const pass = [];
  for (let i = 0; i < 6; i++) pass.push({
    open: floor(ringGeometry(0.52, 0.78), GREEN, 3), disc: floor(new THREE.CircleGeometry(0.52, 20).rotateX(-Math.PI / 2), GREEN, 2, 0.4),
    risky: floor(ringGeometry(0.4, 0.5, 6, 0.5), RISK, 3), arrow: upright(0.26, 0.42, GREEN), state: '', grow: 0, seen: false,
  });

  // the training: the star to run to, see state.drill.target
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.3 : 0.68; starShape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
  const goalStar = new THREE.Group(), starFace = new THREE.ShapeGeometry(starShape); goalStar.visible = false; group.add(goalStar);
  for (const [color, size, order] of [['#12224a', 1.28, 8], [YELLOW, 1, 9]]) {
    const n = new THREE.Mesh(starFace, flat(color)); n.scale.setScalar(size); n.position.z = order * 0.01; n.renderOrder = order; n.material.depthTest = false; goalStar.add(n);
  }
  goalStar.rotation.y = -Math.PI / 2;
  const goalRing = floor(ringGeometry(0.95, 1.2, 8, 0.6), YELLOW, 3);

  // big target in the plane of the own goal
  const target = new THREE.Group(); target.visible = false; group.add(target);
  const T = (geometry, color, order, opacity = 1) => {
    const m = new THREE.Mesh(geometry, flat(color, opacity)); m.rotation.z = Math.PI / 2; m.material.depthTest = false; m.renderOrder = order; m.frustumCulled = false; target.add(m); return m;
  };
  T(new THREE.CircleGeometry(0.34, 28).rotateX(-Math.PI / 2), '#ff2d55', 20, 0.35);
  T(ringGeometry(0.29, 0.42), '#ffffff', 21); T(ringGeometry(0.31, 0.4), '#ff2d55', 22);
  T(new THREE.CircleGeometry(0.075, 14).rotateX(-Math.PI / 2), '#ffffff', 22);
  const shrinkEdge = T(ringGeometry(0.93, 1.07), '#ffffff', 21, 0.9), shrink = T(ringGeometry(0.96, 1.04), '#ff2d55', 22);
  let shotRef = null, shotFrom = 0;

  // aim help: soft frame and four corner spots in the opponent goal
  const aimB = new Builder(), gz = GOAL.halfWidth, h = GOAL.height;
  for (const z of [-1, 1]) for (const y of [0.38, h - 0.38]) {
    const pts = []; for (let i = 0; i <= 20; i++) { const a = i / 10 * Math.PI; pts.push([Math.cos(a) * 0.23 + y, Math.sin(a) * 0.23 + z * (gz - 0.38)]); }
    aimB.line(pts, 0.08); aimB.fan([y, z * (gz - 0.38)], pts.map((p) => [y + (p[0] - y) * 0.35, z * (gz - 0.38) + (p[1] - z * (gz - 0.38)) * 0.35]), { color: '#fff' });
  }
  const aim = new THREE.Mesh(aimB.build().rotateZ(Math.PI / 2), flat('#fff27a', 0.8));
  aim.position.set(19.93, 0, 0); aim.renderOrder = 7; aim.visible = false; aim.frustumCulled = false; group.add(aim);

  // where the child aims: a big cross-hair in the goal and the way of the ball on the floor
  const cross = new THREE.Group(); cross.visible = false; group.add(cross);
  const X = (geometry, color, order) => {
    const m = new THREE.Mesh(geometry, flat(color)); m.rotation.z = Math.PI / 2; m.material.depthTest = false; m.renderOrder = order; m.frustumCulled = false; cross.add(m); return m;
  };
  X(ringGeometry(0.24, 0.46), '#12224a', 20);
  const crossRing = X(ringGeometry(0.28, 0.42), GREEN, 21);
  X(new THREE.CircleGeometry(0.1, 16).rotateX(-Math.PI / 2), '#ffffff', 21);
  const laneEdge = floor(new THREE.PlaneGeometry(1, 0.42).rotateX(-Math.PI / 2), '#12224a', 2, 0.5);
  const lane = floor(new THREE.PlaneGeometry(1, 0.22).rotateX(-Math.PI / 2), GREEN, 3, 0.95);
  const chanceColors = [RISK, YELLOW, GREEN].map(linear);

  let time = 0;
  const put = (m, f, s = 1) => { m.visible = true; m.position.x = f.x; m.position.z = f.z; m.scale.setScalar(s); };
  const list = group.children;

  return {
    target,
    // where(id) gives the drawn position { x, z, y } of a player or null
    update(state, where, dt) {
      time += dt;
      for (let i = 0; i < list.length; i++) list[i].visible = false;
      for (let i = 0; i < 6; i++) pass[i].seen = false;
      if (!state) return;
      const beat = 1 + Math.sin(time * 6) * 0.06, hop = Math.abs(Math.sin(time * 4)) * 0.14;
      const active = state.phase === 'play' || state.phase === 'seven' || state.phase === 'kickoff';
      const ball = state.ball || null, owner = ball && ball.owner !== null && ball.owner !== undefined ? where(ball.owner) : null;
      const homeBall = state.possession === HOME;

      const to = active && state.drill ? state.drill.target : null;
      if (to) { put(goalRing, to, beat); goalRing.rotation.y = time; goalStar.visible = true; goalStar.position.set(to.x, 1.25 + hop, to.z); }

      if (active && owner) {
        if (state.players[ball.owner] && state.players[ball.owner].team === HOME) { put(carrier, owner, beat); put(carrierGlow, owner, beat); }
        else { put(enemy, owner, beat); enemy.rotation.y = time * 1.5; }
      }
      if (active && !homeBall) {
        const d = state.controlled === null || state.controlled === undefined ? null : where(state.controlled);
        if (d && state.players[state.controlled].team === HOME) {
          put(defender, d, beat); put(defenderSpin, d); defenderSpin.rotation.y = time * 2;
          defenderArrow.visible = !state.shot; defenderArrow.position.set(d.x, 2.15 + d.y + hop, d.z);
        }
      }
      if (active && homeBall && Array.isArray(state.passOptions)) for (let i = 0; i < state.passOptions.length; i++) {
        const o = state.passOptions[i], f = o ? where(o.id) : null, m = o ? pass[o.id - 1] : null;
        if (!f || !m || (ball && ball.owner === o.id)) continue;
        // a little hysteresis, so a marker does not flicker between the two looks
        const open = num(o.open, 0) > (m.state === 'open' ? 0.45 : 0.55);
        const next = open ? 'open' : 'risky';
        if (next !== m.state) { m.state = next; m.grow = 0; }
        m.seen = true; m.grow = Math.min(1, m.grow + dt * 5);
        const g = 0.4 + 0.6 * m.grow;
        if (open) {
          put(m.open, f, g * beat); put(m.disc, f, g * beat);
          m.arrow.visible = true; m.arrow.position.set(f.x, 2.12 + f.y + hop, f.z); m.arrow.scale.setScalar(g);
        } else { put(m.risky, f, g); m.risky.rotation.y = time * 0.6; }
      }
      for (let i = 0; i < 6; i++) if (!pass[i].seen) pass[i].state = '';

      const shot = state.shot;
      if (shot && shot.team === AWAY && ball) {
        // progress comes from the ball itself, so it fits any slow motion
        const left = Math.max(0, num(ball.x) + 20);
        if (shotRef !== shot || left > shotFrom) { if (shotRef !== shot) shotFrom = 0; shotRef = shot; shotFrom = Math.max(shotFrom, left, 0.5); }
        target.visible = true;
        target.position.set(-20, clamp(num(shot.y, 1), 0.1, 2.4), clamp(num(shot.z), -2.4, 2.4));
        const s = 0.42 + 0.95 * clamp(left / shotFrom, 0, 1);
        shrink.scale.set(s, 1, s); shrinkEdge.scale.set(s, 1, s);
      } else shotRef = null;

      const c = owner && state.players[ball.owner].team === HOME ? owner : null;
      if (c && state.aim) {
        const { z, y, chance } = state.aim, color = chanceColors[chance > 0.6 ? 2 : chance > 0.35 ? 1 : 0];
        cross.visible = true; cross.position.set(19.9, y, z); cross.scale.setScalar(1.35 * beat);
        crossRing.material.color.copy(color); lane.material.color.copy(color);
        const dx = 20 - c.x, dz = z - c.z;
        for (const l of [laneEdge, lane]) {
          l.visible = true; l.position.x = c.x + dx / 2; l.position.z = c.z + dz / 2;
          l.scale.x = Math.hypot(dx, dz); l.rotation.y = -Math.atan2(dz, dx);
        }
      } else if (active && homeBall && c && c.x > 6) { aim.visible = true; aim.material.opacity = 0.62 + Math.sin(time * 3.5) * 0.2; }
    },
  };
}
