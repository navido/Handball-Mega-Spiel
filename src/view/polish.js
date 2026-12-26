// Gloss and light that the plain Lambert materials do not have. Small additions to their shaders, no extra pass.
// The define POLISH switches the costly part off on slow devices, see setPolish().
import { AREA_LIGHT } from './light.js';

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

// Bright edge from above and highlights. gloss: a number for the whole mesh, or null = the vertex attribute "gloss".
export function polishFigure(material, gloss = null) {
  prepare(material, gloss === null ? {} : { GLOSS: f(gloss) });
  material.onBeforeCompile = (s) => {
    s.vertexShader = `
#ifdef POLISH
varying vec3 vEdgeN; varying vec3 vEdgeV; varying float vGloss;
#ifndef GLOSS
attribute float gloss;
#endif
#endif
` + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
#ifdef POLISH
  vEdgeN = transformedNormal; vEdgeV = -mvPosition.xyz;
  #ifdef GLOSS
  vGloss = GLOSS;
  #else
  vGloss = gloss;
  #endif
#endif`);
    s.fragmentShader = `
#ifdef POLISH
varying vec3 vEdgeN; varying vec3 vEdgeV; varying float vGloss;
#endif
` + s.fragmentShader.replace('#include <envmap_fragment>', `
#if defined( POLISH ) && NUM_DIR_LIGHTS > 0
  vec3 eN = normalize(vEdgeN), eV = normalize(vEdgeV), eL = directionalLights[0].direction;
  float edge = 1. - clamp(dot(eN, eV), 0., 1.);
  float above = clamp(eN.y * .6 + .5, 0., 1.);
  outgoingLight += directionalLights[0].color * edge * edge * edge * above * (.1 + diffuseColor.rgb * .5);
  float shine = max(dot(eN, normalize(eL + eV)), 0.);
  outgoingLight += directionalLights[0].color * vGloss * (pow(shine, 38.) * .5 + pow(shine, 8.) * .06);
#endif`);
  };
  return material;
}

// The floor: brighter in the middle, darker at the boards, and the lamps of the roof as soft reflections.
export function polishFloor(material) {
  const { lamps, pool, boards } = AREA_LIGHT;
  prepare(material, {});
  material.onBeforeCompile = (s) => {
    // three.js does not give cameraPosition to Lambert materials, so it comes from the view matrix
    s.vertexShader = 'varying vec3 vFloor; varying vec3 vEye;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vFloor = (modelMatrix * vec4(position, 1.)).xyz; vEye = -viewMatrix[3].xyz * mat3(viewMatrix);');
    s.fragmentShader = 'varying vec3 vFloor; varying vec3 vEye;\n' + s.fragmentShader.replace('#include <envmap_fragment>', `
  float far = length(vFloor.xz / vec2(${f(pool.x)}, ${f(pool.z)}));
  float light = mix(${f(pool.bright)}, ${f(pool.dark)}, smoothstep(.25, 1.35, far));
  vec2 wall = vec2(${f(boards.x)} - vFloor.x, ${f(boards.z)} - abs(vFloor.z));
  light *= .62 + .38 * smoothstep(0., 1.6, min(wall.x, wall.y));
  outgoingLight *= light;
#ifdef POLISH
  vec3 ray = normalize(vFloor - vEye);
  vec2 hit = vFloor.xz + ray.xz * (${f(lamps.mirror)} / max(-ray.y, .05));
  vec2 lamp = abs(mod(hit - vec2(${f(lamps.x0)}, ${f(lamps.z0)}) + vec2(${f(lamps.dx / 2)}, ${f(lamps.dz / 2)}), vec2(${f(lamps.dx)}, ${f(lamps.dz)})) - vec2(${f(lamps.dx / 2)}, ${f(lamps.dz / 2)}));
  float glow = (1. - smoothstep(.3, 3.4, lamp.x)) * (1. - smoothstep(0., 1.7, lamp.y));
  glow *= 1. - smoothstep(${f(-lamps.z0 + 1)}, ${f(-lamps.z0 + 3)}, abs(hit.y));
  float flat_ = 1. + ray.y;
  outgoingLight += vec3(1., .97, .9) * light * (glow * (.08 + .26 * flat_ * flat_) + .02 * flat_ * flat_);
#endif`);
  };
  return material;
}
