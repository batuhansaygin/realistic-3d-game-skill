// Interior mapping: a room behind every window of a facade, drawn by the fragment shader. No geometry, no texture.
// The view ray is intersected with a box behind the glass. Put it on the window faces only.
// Needs world-aligned storeys (y up); the wall may point in any horizontal direction.

/** @param {import('three').MeshStandardMaterial} material  a smooth dark glass material (its reflections stay on top) */
export function patchWindowRooms(material, { room = [3, 2.8, 4], light = 0.05 } = {}) {
  const uniforms = { uRoom: { value: room }, uRoomLight: { value: light } };
  const before = material.onBeforeCompile;
  const keyBefore = material.customProgramCacheKey?.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    before?.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRoomP;')
      .replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 roomP = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  roomP = instanceMatrix * roomP;
#endif
  vRoomP = ( modelMatrix * roomP ).xyz; }`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vRoomP; uniform vec3 uRoom; uniform float uRoomLight;
float roomHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
vec3 roomColour() {
  vec3 ray = normalize( vRoomP - cameraPosition );
  vec3 n = normalize( cross( dFdx( vRoomP ), dFdy( vRoomP ) ) ); if ( dot( n, ray ) > 0.0 ) n = - n; // out of the wall
  vec3 u = normalize( cross( vec3( 0.0, 1.0, 0.0 ), n ) );                                          // along the wall
  vec3 d = vec3( dot( ray, u ), ray.y, - dot( ray, n ) );                                            // z = into the room
  vec2 at = vec2( dot( vRoomP, u ), vRoomP.y ) / uRoom.xy, cell = floor( at );
  vec3 p = vec3( ( at - cell ) * uRoom.xy, 0.0 );
  vec3 far = ( step( vec3( 0.0 ), d ) * uRoom - p ) / ( d + ( step( vec3( 0.0 ), d ) * 2.0 - 1.0 ) * 1e-5 ); // distance to the 3 walls ahead
  float t = min( far.x, min( far.y, far.z ) );
  float id = roomHash( cell );
  vec3 c = mix( vec3( 0.62, 0.58, 0.52 ), vec3( 0.50, 0.55, 0.60 ), id );                            // wall
  if ( t == far.y ) c = d.y > 0.0 ? vec3( 0.75 ) : vec3( 0.28, 0.22, 0.17 );                          // ceiling, floor
  else if ( t == far.x ) c *= 0.8;
  float depth = clamp( ( p.z + d.z * t ) / uRoom.z, 0.0, 1.0 );
  c *= mix( 1.0, 0.25, depth );                                                                      // daylight falls off inwards
  if ( p.y > uRoom.y * ( 1.0 - 0.7 * fract( id * 7.3 ) * step( 0.5, id ) ) ) c = vec3( 0.7, 0.68, 0.62 ); // a blind, half down
  return c * uRoomLight;
}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += roomColour();');
  };
  material.customProgramCacheKey = () => `${keyBefore?.() ?? ''}|window-rooms`;
  material.needsUpdate = true;
  return uniforms;
}
