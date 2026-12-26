// Gloss and light that the plain Lambert materials do not have. Small additions to their shaders, no extra pass.
// The define POLISH switches the costly part off on slow devices, see setPolish().
import * as THREE from 'three';
import { AREA_LIGHT } from './light.js';
import { makeNoise } from './noise.js';

// Filmic light: bright spots roll off softly instead of clipping, as in ACES. Full ACES made the wooden floor flat and
// the shirts pale, so everything below KNEE stays as it is and bright colours keep most of their hue.
export function useFilmLight(renderer) {
  const chunk = THREE.ShaderChunk, plain = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
  chunk.tonemapping_pars_fragment = chunk.tonemapping_pars_fragment.replace(plain, `vec3 CustomToneMapping( vec3 color ) {
  const float KNEE = .62;
  color *= toneMappingExposure;
  float peak = max(color.r, max(color.g, color.b));
  if (peak <= KNEE) return color;
  float soft = KNEE + (1. - KNEE) * (1. - exp((KNEE - peak) / (1. - KNEE)));
  return mix(color * soft / peak, vec3(soft), .35 * smoothstep(1.5, 4., peak)); // very bright turns white
}`);
  renderer.toneMapping = THREE.CustomToneMapping;
}

let shared = null;
function noise() {
  if (shared) return shared;
  shared = new THREE.DataTexture(makeNoise(128), 128, 128, THREE.RGBAFormat);
  shared.wrapS = shared.wrapT = THREE.RepeatWrapping;
  shared.magFilter = THREE.LinearFilter; shared.minFilter = THREE.LinearMipmapLinearFilter;
  shared.generateMipmaps = true; shared.needsUpdate = true;
  return shared;
}

const f = (v) => v.toFixed(3);

function prepare(material, defines) {
  material.defines = { ...material.defines, ...defines, POLISH: '' };
  material.userData.polish = true;
  return material;
}

export function setPolish(material, on) {
  if (!material.userData.polish) return;
  if (on) material.defines.POLISH = ''; else delete material.defines.POLISH;
  material.needsUpdate = true;
}

// Bright edge from above, highlights, and for the figures fabric and strands of hair. gloss: a number for the whole mesh, or null = the vertex attribute "gloss".
export function polishFigure(material, gloss = null) {
  prepare(material, gloss === null ? {} : { GLOSS: f(gloss) });
  material.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: noise() };
    s.vertexShader = `
#ifdef POLISH
varying vec3 vEdgeN; varying vec3 vEdgeV; varying vec3 vBind; varying float vGloss;
#ifndef GLOSS
attribute float gloss;
#endif
#endif
` + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
#ifdef POLISH
  vEdgeN = transformedNormal; vEdgeV = -mvPosition.xyz; vBind = position;
  #ifdef GLOSS
  vGloss = GLOSS;
  #else
  vGloss = gloss;
  #endif
#endif`);
    s.fragmentShader = `
#ifdef POLISH
varying vec3 vEdgeN; varying vec3 vEdgeV; varying vec3 vBind; varying float vGloss; uniform sampler2D uNoise;
#endif
` + s.fragmentShader.replace('#include <envmap_fragment>', `
#if defined( POLISH ) && NUM_DIR_LIGHTS > 0
  float gleam = vGloss;
  #ifndef GLOSS
  if (vGloss > .3 && vGloss < .6) { // hair: strands run down from the crown, the same on both sides
    float strand = texture2D(uNoise, vec2(atan(abs(vBind.x), vBind.z + .02) * .55, vBind.y * .35)).g;
    outgoingLight *= .62 + .72 * strand; gleam *= .25 + 1.5 * strand;
  } else if (vGloss < .05 && vBind.y < 1.3) { // fabric: soft folds and a fine weave
    vec2 cloth = vec2(vBind.x + vBind.z * .8, vBind.y);
    outgoingLight *= .86 + .2 * texture2D(uNoise, cloth * vec2(1.1, .45)).r + .08 * texture2D(uNoise, cloth * 3.1).g;
  }
  #endif
  vec3 eN = normalize(vEdgeN), eV = normalize(vEdgeV), eL = directionalLights[0].direction;
  float edge = 1. - clamp(dot(eN, eV), 0., 1.);
  float above = clamp(eN.y * .6 + .5, 0., 1.);
  outgoingLight += directionalLights[0].color * edge * edge * edge * above * (.1 + diffuseColor.rgb * .5);
  float shine = max(dot(eN, normalize(eL + eV)), 0.);
  outgoingLight += directionalLights[0].color * gleam * (pow(shine, 38.) * .5 + pow(shine, 8.) * .06);
#endif`);
  };
  return material;
}

// Walls and stands: soft patches and grain instead of flat colours.
export function polishWall(material) {
  prepare(material, {});
  material.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: noise() };
    s.vertexShader = 'varying vec2 vWall;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vWall = vec2(position.x + position.z * .93, position.y + position.z * .17 - position.x * .11);`);
    s.fragmentShader = 'varying vec2 vWall; uniform sampler2D uNoise;\n' + s.fragmentShader.replace('#include <envmap_fragment>', `
#ifdef POLISH
  outgoingLight *= .8 + .26 * texture2D(uNoise, vWall / 17.).r + .14 * texture2D(uNoise, vWall.yx / 5.3).g;
#endif`);
  };
  return material;
}

// surface: normal (R, G) and roughness (B) of the boards, same size as the colour picture.
// The floor: brighter in the middle, darker at the boards, and the lamps of the roof as soft reflections.
export function polishFloor(material, surface, mirror) {
  const { lamps, pool, boards } = AREA_LIGHT;
  prepare(material, {});
  material.userData.surface = surface;
  material.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: noise() }; s.uniforms.uSurface = { value: surface };
    Object.assign(s.uniforms, mirror);
    // three.js does not give cameraPosition to Lambert materials, so it comes from the view matrix
    s.vertexShader = 'varying vec3 vFloor; varying vec3 vEye;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vFloor = (modelMatrix * vec4(position, 1.)).xyz; vEye = -viewMatrix[3].xyz * mat3(viewMatrix);');
    s.fragmentShader = 'varying vec3 vFloor; varying vec3 vEye; uniform sampler2D uNoise; uniform sampler2D uSurface; uniform sampler2D uMirror; uniform vec2 uScreen;\n' + s.fragmentShader.replace('#include <envmap_fragment>', `
  float far = length(vFloor.xz / vec2(${f(pool.x)}, ${f(pool.z)}));
  float light = mix(${f(pool.bright)}, ${f(pool.dark)}, smoothstep(.25, 1.35, far));
  vec2 wall = vec2(${f(boards.x)} - vFloor.x, ${f(boards.z)} - abs(vFloor.z));
  light *= .62 + .38 * smoothstep(0., 1.6, min(wall.x, wall.y));
#ifdef POLISH
  vec2 spot = vFloor.xz;
  // two sizes turned against each other, so the repeat stays invisible
  float patch_ = texture2D(uNoise, spot / 23.).r * .6 + texture2D(uNoise, vec2(spot.x * .8 - spot.y * .6, spot.x * .6 + spot.y * .8) / 9.1).r * .4;
  light *= .88 + .24 * patch_;
#endif
  outgoingLight *= light;
#ifdef POLISH
  vec4 grain = texture2D(uNoise, spot / vec2(4.7, 1.3));
  vec3 board = texture2D(uSurface, vUv).rgb;
  vec2 bump = (board.rg - .5) * 2. + (grain.ba - .5) * .12;
  // 0 = fresh varnish, 1 = worn and matt: around the middle and in front of the goals people run most
  float worn = 1. - smoothstep(2., 9., length(vec2(abs(abs(vFloor.x) - 11.) * .9, vFloor.z)));
  float rough = clamp(board.b * .55 + (patch_ - .5) * .9 + worn * .22 + grain.g * .1, .05, 1.);
  outgoingLight *= (.96 + .08 * grain.g) * (1. + dot(bump, vec2(-.45, -.45)));
  vec3 ray = normalize(vFloor - vEye);
  // players in the varnish: the rougher the floor, the wider the four points that are read
  vec2 at = vec2(gl_FragCoord.x / uScreen.x, 1. - gl_FragCoord.y / uScreen.y) + bump * vec2(.006, .01);
  vec2 wide = vec2(.0015, .004) + rough * vec2(.005, .014), turn = vec2(wide.x, -wide.y) * .5;
  vec4 image = (texture2D(uMirror, at + wide) + texture2D(uMirror, at - wide) + texture2D(uMirror, at + turn) + texture2D(uMirror, at - turn)) * .25;
  float flat0 = 1. + ray.y;
  float strength = (1.1 - rough * .7) * (.27 + .55 * flat0 * flat0);
  outgoingLight = outgoingLight * (1. - image.a * strength) + image.rgb * image.rgb * strength; // squared: about linear
  ray = reflect(ray, normalize(vec3(bump.x * .1, 1., bump.y * .1))) * vec3(1., -1., 1.);
  vec2 hit = vFloor.xz + ray.xz * (${f(lamps.mirror)} / max(-ray.y, .05));
  vec2 lamp = abs(mod(hit - vec2(${f(lamps.x0)}, ${f(lamps.z0)}) + vec2(${f(lamps.dx / 2)}, ${f(lamps.dz / 2)}), vec2(${f(lamps.dx)}, ${f(lamps.dz)})) - vec2(${f(lamps.dx / 2)}, ${f(lamps.dz / 2)}));
  float glow = (1. - smoothstep(.9 - rough, 2.2 + rough * 1.6, lamp.x)) * (1. - smoothstep(.25 - rough * .25, .8 + rough * 1.6, lamp.y));
  glow *= 1. - smoothstep(${f(-lamps.z0 + 1)}, ${f(-lamps.z0 + 3)}, abs(hit.y));
  float flat_ = 1. + ray.y;
  outgoingLight += vec3(1., .97, .9) * light * (glow * (1.35 - rough) * (.09 + .3 * flat_ * flat_) + .02 * flat_ * flat_);
#endif`);
  };
  return material;
}
