# Surfaces: materials, water, reflections, windows

## PBR in five decisions
1. Metal or not: `metalness` 0 or 1.
2. Base colour from a measured range; no light or shadow baked in.
3. **Roughness, and how it varies.** The strongest single cure for "plastic": fingerprints, wear at edges, dust in corners. Constant roughness never happens outdoors. Rough guides: wet asphalt 0.1-0.3, varnished wood 0.3, painted steel 0.4, concrete 0.85, dry asphalt 0.9.
4. Normal map: the surface's small tilt. Every point has its own tilt; that is what turns plastic into stone.
5. Occlusion map for crevices only.

Layers: car paint and lacquer are `MeshPhysicalMaterial` `clearcoat`; cloth is `sheen`; thin glass is `transmission` only for hero objects (it renders the scene again), otherwise plain alpha with reflections.

## Textures and normal maps
- sRGB for colour, `NoColorSpace` for normal / roughness / metal / height. A normal map read as sRGB gives subtly wrong light everywhere.
- OpenGL (+Y up) normals in three.js; DirectX maps need `normalScale.y = -1`. If bumps look like dents, this is why.
- Mipmaps and anisotropy 8 to 16 on ground seen at a grazing angle. Specular sparkle far away: raise roughness with the mip's lost normal variance.
- KTX2 / Basis cuts GPU memory 4 to 8 times. A PNG's file size says nothing: 4096 x 4096 RGBA is 85 MB with mips.

## Hiding the tile: procedural noise
- Break repetition at three scales: slow brightness patches (10 to 50 m), the texture, fine grain close up. Sample the same texture at two scales that do not divide each other.
- World-space coordinates, so neighbouring meshes agree. Fade noise out before it is smaller than a pixel (`fwidth`), or it shimmers.
- Value noise in a small tiling texture is much faster than several octaves of simplex per pixel.

## Displacement
Real geometry only where the silhouette matters (rocks, kerbs, waves at the shore). Elsewhere parallax mapping, elsewhere a normal map.

## Light through things
- Leaves let through about as much light as they reflect, shifted to yellow-green. [leaf-light.js](../assets/leaf-light.js) adds it in one line of shading, using the shadow already computed. Only the leaves, never the bark. Keep it off in overcast and at night; it is, because it follows the sun's light.
- Skin and wax: wrap the diffuse term, tint the shadow edge red. A separable screen-space blur is worth it only for close-up faces. (three.js's `SSSNode` is screen-space **shadows**, not scattering.)

## Water
Blue paint becomes water through, in this order:
1. **Fresnel**: about 2 % reflection looking down, nearly all at the horizon.
2. Two normal layers with different scale and direction, moving at wave speed. One layer looks like a sliding carpet.
3. **Depth colour**: `transmitted = bottom * exp(-absorption * depth)`; red goes first.
4. Sun glint from the same sun, wide when the water is rough.
5. Foam where water meets things or breaks, from the depth difference.
Displace vertices only for waves taller than about 20 cm. `Water` (planar) and `Water2` (flow) are fine starting points. For a waterfall: stretched noise scrolling down a mesh, plus lit spray particles at the foot.

## Reflections: pick the cheapest that shows what matters
| Method | Shows | Misses | Price |
|---|---|---|---|
| Environment map | sky, far world | near objects | none |
| Box-projected local probe | a room | moving things | one cube, rarely redrawn |
| Screen-space (SSR) | whatever is on screen | off-screen, backs | 0.5 to 2 ms |
| Planar (`Reflector`) | everything, sharp | only one flat plane | the scene drawn twice |

- Wet ground is a **blurred vertical streak**, not a mirror. Only standing water is sharp. Wetness also darkens porous surfaces (to about 0.6 of dry albedo) and drowns the normal map.
- A miss in SSR falls back to the environment map, faded, never to black.
- Clip and simplify the planar pass: no shadows, no particles, half resolution.

## Interior mapping
[window-rooms.js](../assets/window-rooms.js): the shader intersects the view ray with a box behind the pane. Vary wall colour, blinds and lamps by a hash of the cell. Daytime rooms are 20 to 50 times darker than outside: if you can read the room at noon from across the street, it is too bright. The glass still reflects on top.
