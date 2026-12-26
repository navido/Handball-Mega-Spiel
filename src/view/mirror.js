// Reflection of players, ball and goals in the varnish of the floor. A second camera below the floor draws them into
// a small picture, polishFloor() reads it. Small on purpose: it saves time, and the varnish blurs it anyway.
// No mipmaps for the blur: making and reading them took longer than everything else on the floor together.
import * as THREE from 'three';

export const MIRRORED = 1; // layer of everything that shows in the floor

const WIDTH = 256, HEIGHT = 128;
const FLIP = new THREE.Matrix4().makeScale(1, -1, 1);
const NOTHING = new THREE.Color(0);

export function createMirror() {
  const target = new THREE.WebGLRenderTarget(WIDTH, HEIGHT, { minFilter: THREE.LinearFilter, generateMipmaps: false, stencilBuffer: false });
  target.texture.encoding = THREE.sRGBEncoding; // the same shaders as on the screen
  const cam = new THREE.PerspectiveCamera();
  cam.layers.set(MIRRORED);
  const uniforms = { uMirror: { value: target.texture }, uScreen: { value: new THREE.Vector2(1, 1) } };
  const P = new THREE.Vector3();
  return {
    uniforms,
    // Is a player at x, z in the picture? The others need no second drawing.
    sees(main, x, z) {
      P.set(x, 0, z).project(main);
      return P.z < 1 && Math.abs(P.x) < 1.15 && P.y > -1.3 && P.y < 1.3;
    },
    render(renderer, scene, main) {
      // Mirrored at the floor, and upside down again in the picture, so that front sides stay front sides.
      cam.matrixWorld.multiplyMatrices(FLIP, main.matrixWorld).multiply(FLIP);
      cam.matrixWorld.decompose(cam.position, cam.quaternion, cam.scale);
      cam.projectionMatrix.copy(main.projectionMatrix); cam.projectionMatrixInverse.copy(main.projectionMatrixInverse);
      renderer.getDrawingBufferSize(uniforms.uScreen.value);
      const { background } = scene, shadows = renderer.shadowMap.autoUpdate;
      scene.background = null; renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(target); renderer.setClearColor(NOTHING, 0); renderer.clear();
      renderer.render(scene, cam);
      renderer.setRenderTarget(null);
      scene.background = background; renderer.shadowMap.autoUpdate = shadows;
    },
  };
}
