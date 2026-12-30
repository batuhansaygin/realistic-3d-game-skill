// Light through leaves: a one-line cousin of subsurface scattering for alpha-cut foliage.
// Adds the sunlight that arrives on the far side of a leaf. No new light, pass, texture or draw call.
// Works on MeshStandardMaterial / MeshPhysicalMaterial / MeshLambertMaterial with side: DoubleSide.
import { Color } from 'three';

/** @param {import('three').Material} material  leaves only; keep the bark on its own material */
export function patchLeafLight(material, { transmittance = 0.8, tint = new Color(1.0, 1.05, 0.45) } = {}) {
  const uniforms = { uLeafT: { value: transmittance }, uLeafTint: { value: tint } };
  const before = material.onBeforeCompile;
  const keyBefore = material.customProgramCacheKey?.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    before?.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLeafT; uniform vec3 uLeafTint;')
      // `directLight` still holds the last light of the loop here: three.js runs directional lights last, and its
      // colour is already multiplied by the shadow, so the shadow map is not read a second time.
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{
  float back = saturate( - dot( geometryNormal, directLight.direction ) );            // lit from behind
  float ahead = pow( saturate( dot( - geometryViewDir, directLight.direction ) ), 6.0 ); // looking into the sun
  reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * uLeafTint * uLeafT * RECIPROCAL_PI * ( back + 0.6 * ahead );
}
#endif`);
  };
  material.customProgramCacheKey = () => `${keyBefore?.() ?? ''}|leaf-light`;
  material.needsUpdate = true;
  return uniforms;
}
