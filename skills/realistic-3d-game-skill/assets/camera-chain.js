// The camera: scene -> contact shade -> glare -> lens -> tone curve. Order matters; see references/camera.md.
// Everything before OutputPass works on linear HDR light, everything after it on the finished picture.
import { HalfFloatType, Vector2, WebGLRenderTarget } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const Grade = {
  uniforms: { tDiffuse: { value: null }, uContrast: { value: 1.04 }, uSaturation: { value: 1.04 }, uFalloff: { value: 0.25 }, uFrame: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uContrast, uSaturation, uFalloff, uFrame;
float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
void main() {
  vec3 c = texture2D( tDiffuse, vUv ).rgb;
  c = ( c - 0.5 ) * uContrast + 0.5;
  c = mix( vec3( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ), c, uSaturation );
  vec2 r = vUv - 0.5; c *= 1.0 - uFalloff * dot( r, r );
  c += ( ign( gl_FragCoord.xy + 5.588 * uFrame ) - 0.5 ) / 255.0; // dither: no bands in the sky
  gl_FragColor = vec4( c, 1.0 );
}`,
};

/** `white` = the scene-light value of a sunlit white wall in YOUR scene (sun intensity x 0.9 / PI is a good start). Glare is set from it.
 *  quality 0 = direct (no chain), 1 = glare + grade, 2 = + ambient occlusion. `photo` adds depth of field: stills only. */
export function createCameraChain(renderer, scene, camera, { quality = 2, photo = false, focus = 8, white = 1.5 } = {}) {
  const size = renderer.getDrawingBufferSize(new Vector2());
  if (quality === 0) return { render: () => renderer.render(scene, camera), setSize() {}, dispose() {}, passes: {} };
  const target = new WebGLRenderTarget(size.x, size.y, { type: HalfFloatType, samples: 4 }); // HDR, and MSAA inside the chain
  const composer = new EffectComposer(renderer, target);
  const passes = {};
  composer.addPass(new RenderPass(scene, camera));
  if (quality > 1) {
    passes.ao = new GTAOPass(scene, camera, size.x, size.y);
    passes.ao.blendIntensity = 0.8;
    passes.ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1 }); // metres: contact shade, not dirt
    composer.addPass(passes.ao);
  }
  passes.bloom = new UnrealBloomPass(new Vector2(size.x / 2, size.y / 2), 0.06, 0.5, 4 * white); // only what clearly outshines a sunlit wall: lamps, glints, the sun
  // A sky's sun disc is thousands of times brighter than paper. Unlimited, it washes the whole picture out, so cap what one pixel may add.
  const high = passes.bloom.materialHighPassFilter, read = 'vec4 texel = texture2D( tDiffuse, vUv );';
  if (high?.fragmentShader.includes(read)) high.fragmentShader = high.fragmentShader.replace(read, `vec4 texel = min( texture2D( tDiffuse, vUv ), vec4( ${(12 * white).toFixed(2)} ) );`);
  else console.warn('camera chain: the bloom shader changed, glare is not capped');
  composer.addPass(passes.bloom);
  if (photo) composer.addPass((passes.dof = new BokehPass(scene, camera, { focus, aperture: 0.0006, maxblur: 0.008 })));
  composer.addPass(new OutputPass()); // tone curve + sRGB, once, here
  composer.addPass((passes.grade = new ShaderPass(Grade)));
  return {
    passes,
    render(dt) { passes.grade.uniforms.uFrame.value = (passes.grade.uniforms.uFrame.value + 1) % 64; composer.render(dt); },
    setSize(w, h) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); },
    dispose() { for (const p of composer.passes) p.dispose?.(); composer.dispose(); },
  };
}
