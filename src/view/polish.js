// The material of the players: gloss, bright edge, fabric, strands of hair, and a light of their own. No extra pass.
// The define POLISH switches the costly part off on slow devices, see setPolish().
import * as THREE from 'three';
import { mark } from './paint.js';
import { makeNoise } from './noise.js';

// The light of the players in the hall. It does not depend on the light of the hall, so both can change on their own.
// uOwn: 1 = this light, 0 = the light of the scene, for the TV flight outside.
export const figureLight = { uSun: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uEarth: { value: new THREE.Color() }, uOwn: { value: 1 } };
// Spotlights on the centre: uRing = metres around it that are bright, uStage = 1 during the coin toss. Who stands outside is nearly dark.
export const spotlight = { uStage: { value: 0 }, uRing: { value: 2.5 } };
export function lightFigures({ sun, sky, ground }) {
  figureLight.uSun.value.set(sun).multiplyScalar(1.06); figureLight.uSky.value.set(sky).multiplyScalar(0.56); figureLight.uEarth.value.set(ground).multiplyScalar(0.56);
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

export function setPolish(material, on) {
  if (!material.userData.polish) return;
  if (on) material.defines.POLISH = ''; else delete material.defines.POLISH;
  material.needsUpdate = true;
}

// Bright edge from above, highlights, fabric and strands of hair. The vertex attribute "gloss" says how shiny a part is.
export function polishFigure(material) {
  material.defines = { ...material.defines, POLISH: '' };
  material.userData.polish = true;
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, figureLight, spotlight, { uNoise: { value: noise() }, uMark: mark });
    s.vertexShader = `
uniform vec3 uSun; uniform vec3 uSky; uniform vec3 uEarth; uniform float uOwn, uStage, uRing; varying float vSpot;
#ifdef POLISH
varying vec3 vEdgeN; varying vec3 vEdgeV; varying vec3 vBind; varying float vGloss;
attribute float gloss;
#endif
` + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vSpot = mix(1., mix(1.12, .13, smoothstep(uRing * .8, uRing * 1.5, length((modelMatrix * vec4(transformed, 1.)).xz))), uStage);
#ifdef POLISH
  vEdgeN = transformedNormal; vEdgeV = -mvPosition.xyz; vBind = position;
  vGloss = gloss;
#endif`).replace('#include <lights_lambert_vertex>', `#include <lights_lambert_vertex>
#if NUM_DIR_LIGHTS > 0 && NUM_HEMI_LIGHTS > 0
  vLightFront *= mix(vec3(1.), uSun / max(directionalLights[0].color, vec3(.0001)), uOwn);
  vIndirectFront = mix(vIndirectFront, PI * mix(uEarth, uSky, .5 + .5 * dot(geometry.normal, hemisphereLights[0].direction)), uOwn);
#endif`);
    s.fragmentShader = `
uniform float uMark; uniform vec3 uSun; uniform float uOwn; varying float vSpot;
// Bright spots roll off softly instead of clipping. Everything below KNEE stays as it is, so shirts keep their colours.
vec3 film(vec3 color) {
  const float KNEE = .62;
  float peak = max(color.r, max(color.g, color.b));
  if (peak <= KNEE) return color;
  float soft = KNEE + (1. - KNEE) * (1. - exp((KNEE - peak) / (1. - KNEE)));
  return mix(color * soft / peak, vec3(soft), .35 * smoothstep(1.5, 4., peak)); // very bright turns white
}
#ifdef POLISH
varying vec3 vEdgeN; varying vec3 vEdgeV; varying vec3 vBind; varying float vGloss; uniform sampler2D uNoise;
#endif
` + s.fragmentShader.replace('#include <envmap_fragment>', `
#if defined( POLISH ) && NUM_DIR_LIGHTS > 0
  vec3 lamp = mix(directionalLights[0].color, uSun, uOwn);
  float gleam = vGloss;
  if (vGloss > .3 && vGloss < .6) { // hair: strands run down from the crown, the same on both sides
    float strand = texture2D(uNoise, vec2(atan(abs(vBind.x), vBind.z + .02) * .55, vBind.y * .35)).g;
    outgoingLight *= .62 + .72 * strand; gleam *= .25 + 1.5 * strand;
  } else if (vGloss < .05 && vBind.y < 1.3) { // fabric: soft folds and a fine weave
    vec2 cloth = vec2(vBind.x + vBind.z * .8, vBind.y);
    outgoingLight *= .86 + .2 * texture2D(uNoise, cloth * vec2(1.1, .45)).r + .08 * texture2D(uNoise, cloth * 3.1).g;
  }
  vec3 eN = normalize(vEdgeN), eV = normalize(vEdgeV), eL = directionalLights[0].direction;
  float edge = 1. - clamp(dot(eN, eV), 0., 1.);
  float above = clamp(eN.y * .6 + .5, 0., 1.);
  outgoingLight += lamp * edge * edge * edge * above * (.1 + diffuseColor.rgb * .5);
  float shine = max(dot(eN, normalize(eL + eV)), 0.);
  outgoingLight += lamp * gleam * (pow(shine, 38.) * .5 + pow(shine, 8.) * .06);
#endif`).replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = film(gl_FragColor.rgb * vSpot);')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = 1. - uMark;');
  };
  return material;
}
