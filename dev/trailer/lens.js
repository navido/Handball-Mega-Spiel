// The camera of the trailer: focus, back light and three looks. It must run before the view is created.
import * as THREE from 'three';

const u = (value) => ({ value });
const FOCUS = new THREE.Vector3(), M3 = new THREE.Matrix3(), LOOK = new THREE.Matrix4(), UP = new THREE.Vector3(), V = new THREE.Vector3();
export const LOOKS = { day: 0, night: 1, sticker: 2 };

const lensUniforms = {
  uFocus: u(5), uAperture: u(0.02), uLook: u(0), uSeed: u(0), uInk: u(new THREE.Color('#14204a')), uMid: u(new THREE.Color('#ff7a1a')), uPaper: u(new THREE.Color('#ffe6c8')), uBorder: u(11), uFade: u(1), uGrow: u(1),
};

export const CINE = globalThis.CINE = {
  shot: null, samples: 200, msaa: 8, jitter: null, dim: 1, lift: u(1), beams: null, sun: [-9, 17, -9],
  spots: Array.from({ length: 6 }, () => [0, 0, 2.6]),
  rim: { uRimA: u(new THREE.Vector3()), uRimB: u(new THREE.Vector3()), uRimAC: u(new THREE.Color(0)), uRimBC: u(new THREE.Color(0)), uKey: u(1) },
  rimWorld: [new THREE.Vector3(1, 0.6, 1), new THREE.Vector3(1, 0.4, -1)],
  aim(cam, focus) {
    const s = this.shot;
    if (!s) return;
    cam.position.set(...s.cam);
    UP.set(0, 1, 0); LOOK.lookAt(cam.position, V.set(...s.look), UP); cam.quaternion.setFromRotationMatrix(LOOK);
    if (s.roll) cam.rotateZ(s.roll);
    cam.fov = s.fov; cam.near = s.near || 0.08; if (this.jitter) cam.setViewOffset(...this.jitter); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    focus.set(...(s.light || s.look));
    const inv = M3.setFromMatrix4(cam.matrixWorldInverse);
    this.rim.uRimA.value.copy(this.rimWorld[0]).applyMatrix3(inv).normalize();
    this.rim.uRimB.value.copy(this.rimWorld[1]).applyMatrix3(inv).normalize(); this.last = cam;
    FOCUS.set(...(s.focus || s.look)).applyMatrix4(cam.matrixWorldInverse); lensUniforms.uFocus.value = Math.max(0.1, -FOCUS.z);
    lensUniforms.uAperture.value = s.aperture ?? 0.03;
  },
  set: lensUniforms,
  lens(T, shader, mix, full) {
    const m = mix.uniforms, own = { map: u(null), scene: u(null), depth: m.depth, px: u(new THREE.Vector2()), size: u(new THREE.Vector2()), eye: m.eye, rayX: m.rayX, rayY: m.rayY, rayZ: m.rayZ, near: m.near, far: m.far, base: m.base, aerial: m.aerial, ...lensUniforms };
    const material = shader(`
      uniform sampler2D map, scene, depth; uniform vec2 px, size; uniform vec3 eye, rayX, rayY, rayZ, uInk, uMid, uPaper; uniform float near, far, base, aerial, uFocus, uAperture, uLook, uSeed, uBorder, uFade, uGrow; varying vec2 vUv;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float dist(vec2 uv) {
        float d = texture2D(depth, uv).x;
        if (d < .99999) return near * far / (far - d * (far - near));
        float y = (rayZ + rayX * (uv.x * 2. - 1.) + rayY * (uv.y * 2. - 1.)).y;
        return y < -.0008 ? min((base - eye.y) / y, far) : far;
      }
      float coc(float z) { return min(uAperture * abs(1. / uFocus - 1. / z) * size.y, size.y * .035); }
      vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
      vec3 blurred(vec2 uv, out float own) {
        float z = dist(uv); own = coc(z); vec3 sum = lin(texture2D(map, uv).rgb); float all = 1.;
        float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uSeed * 91., vec2(.06711056, .00583715)))) * 6.283, R = size.y * .035;
        for (int i = 1; i < ${this.samples}; i++) {
          float r = sqrt(float(i) / ${this.samples}.) * R, a = float(i) * 2.39996 + turn; vec2 q = uv + vec2(cos(a), sin(a)) * r * px;
          float zq = dist(q), c = coc(zq); if (zq > z + .02) c = min(c, own * 1.5);
          float w = smoothstep(r - 1.5, r + 1.5, c) / max(c * c, 1.) * max(own * own, 1.); w = min(w, 4.);
          vec3 col = lin(texture2D(map, q).rgb); col *= 1. + 5. * pow(max(col.r, max(col.g, col.b)), 6.) * smoothstep(4., 14., c);
          sum += col * w; all += w;
        }
        return pow(sum / all, vec3(1. / 2.2));
      }
      float who(vec2 uv) { return 1. - texture2D(scene, uv).a; }
      void main() {
        float own; vec3 col; vec2 v = vUv - .5; float lum;
        if (uLook < 1.5) {
          col = blurred(vUv, own);
          lum = dot(col, vec3(.3, .59, .11));
          if (uLook < .5) { // day: clear, warm in the light, soft shoulder
            col = mix(col, smoothstep(0., 1., col), .35); col = mix(vec3(lum), col, 1.06);
            col *= mix(vec3(.97, .99, 1.05), vec3(1.03, 1., .95), smoothstep(.2, .8, lum));
            col *= 1. - dot(v, v) * .45;
          } else { // night: deep black, the light belongs to the lamps
            col = mix(col, smoothstep(.02, .95, col), .55); lum = dot(col, vec3(.3, .59, .11));
            col = mix(vec3(lum), col, 1.12); col += vec3(.0, .012, .035) * (1. - smoothstep(0., .3, lum));
            col *= 1. - dot(v * vec2(1.2, 1.), v) * .85;
          }
          col += (hash(gl_FragCoord.xy + uSeed * 7.) - .5) * mix(.022, .034, uLook);
        } else { // sticker: the place is a two-colour print, the players are cut out
          col = texture2D(map, vUv).rgb; float me = who(vUv), rim = me;
          for (int i = 0; i < 32; i++) { float a = float(i) * .19635; vec2 d = vec2(cos(a), sin(a)) * px; rim = max(rim, max(who(vUv + d * uBorder), who(vUv + d * uBorder * .55)));  }
          float shade = 0.; for (int i = 0; i < 24; i++) { float a = float(i) * .2618; vec2 d = vec2(cos(a), sin(a)) * px * uBorder + vec2(-9., 13.) * px * uGrow; shade = max(shade, who(vUv + d)); }
          vec3 soft = vec3(0.); for (int i = 0; i < 24; i++) { float r = sqrt((float(i) + .5) / 24.) * mix(15., 2., aerial), a = float(i) * 2.39996; soft += texture2D(map, vUv + vec2(cos(a), sin(a)) * r * px).rgb / 24.; }
          lum = clamp((dot(soft, vec3(.35, .5, .15)) - .08) * mix(1.25, 1.75, aerial), 0., 1.);
          vec2 q = gl_FragCoord.xy / (mix(15., 7., aerial) * uGrow) * mat2(.7071, .7071, -.7071, .7071); float dot1 = length(fract(q) - .5);
          vec3 back = mix(uInk, uMid, smoothstep(-.03, .03, lum * 1.9 - .12 - dot1 * .75));
          back = mix(back, uPaper, smoothstep(-.03, .03, (lum - .5) * 2.1 - dot1 * .95));
          back = mix(back, uInk, shade * .7);
          vec3 cut = mix(col, floor(col * 7. + .5) / 7., .35); cut = mix(vec3(dot(cut, vec3(.3, .59, .11))), cut, 1.18); cut = clamp((cut - .5) * 1.1 + .52, 0., 1.);
          col = mix(back, vec3(.995, .985, .965), smoothstep(.4, .6, rim)); col = mix(col, cut, smoothstep(.3, .7, me));
          col += (hash(floor(gl_FragCoord.xy / 1.5)) - .5) * .035;
        }
        gl_FragColor = vec4(col * uFade, 1.);
      }`, own);
    return { material, set(texture, w, h) { own.map.value = texture; own.scene.value = full().texture; own.px.value.set(1 / w, 1 / h); own.size.value.set(w, h); } };
  },
};
