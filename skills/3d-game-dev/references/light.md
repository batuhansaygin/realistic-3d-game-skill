# Light, sky, shadow, air

## HDRI sky and environment map
- Load an equirectangular `.hdr` / `.exr`, filter it with `PMREMGenerator`, set `scene.environment`. Background and reflections may use different sizes: a small filtered map for lighting, a sharp one for the visible sky.
- An HDRI already contains a sun. Paint the sun disc out (or clamp it) in the lighting copy and add a `DirectionalLight` in the same direction, otherwise the sun is counted twice and shadows look washed out.
- Check the sun-to-sky split with a white card: at clear noon the sun gives roughly 80 to 90 % of the light on level ground, near sunset about half or less, under overcast none. Too much sky is the usual reason a scene looks flat.
- Rotate environment, background and light together.
- Rebuild a filtered environment only when the sky really changed (sun moved a fraction of a degree), never each frame.

## Time of day and atmospheric scattering
- Golden light is physics, not a filter: the low sun's path through the air is long, blue is scattered out, the disc turns orange, shadows are lit by blue sky. Get direction and air mass right and the warm / cool contrast appears by itself.
- `Sky` (WebGL) and `SkyMesh` (WebGPU) are good analytic skies; precomputed scattering (Bruneton, Hillaire) is the next step.
- Aerial perspective: `seen = own * exp(-beta d) + air * (1 - exp(-beta d))`. Clear air: beta about 1e-4 per metre. Reported visibility V gives beta = 3.9 / V (3.0 / V for the meteorological 5 % definition).
- `FogExp2` is exp(-(d rho)^2): too clear near, too solid far. When materials tone-map themselves, three.js mixes fog in after the tone curve. For believable haze do it in linear light: patch the fog chunk, or do it in a pass before the tone curve.

## Shadows
- A shadow map's sharpness is `covered metres / map pixels`. 100 m on 2048 is 5 cm: blurred at a wheel. Use cascades (`three/addons/csm/CSM.js`) or nested squares round the camera: about 1 cm where the player looks, 0.5 m far away.
- Snap the shadow camera to whole texels or edges crawl. Redraw far cascades only when the camera has moved a good part of them.
- Prefer `normalBias` over `bias`: acne disappears without shadows letting go of the object ("peter panning").
- Real shadows are sharp at the contact and soften with distance from the caster: the sun is 0.53 degrees wide, so the blur grows about 9 mm per metre. PCSS does this; a constant small blur is a good cheap stand-in.
- As of three.js r187, `PCFSoftShadowMap` is gone from the WebGL renderer (it warns and uses `PCFShadowMap`).
- Foliage casters need `alphaTest`, or trees throw rectangles.

## Contact: ambient occlusion
- It darkens **skylight**, not direct sun. Applied to the whole picture it makes dirt halos on sunlit walls: weaken it on bright pixels or apply it in the ambient term.
- Radius in metres (0.3 to 1.5), not pixels. `GTAOPass` or `GTAONode`. Half resolution with a depth-aware blur is enough.
- For a few important objects compute it exactly: a car or crate over ground is a box, and its sky blocking has a closed form. Cheaper and free of noise.
- Thin gaps the shadow map misses (tyre on road, foot on floor): a few steps of screen-space shadows, `SSSNode` on WebGPU.

## Bounced light
- Cheap and very effective: tint the lower hemisphere of the ambient light with the ground's real colour x its illumination. Red brick then warms the shade beside it.
- Static world: bake light maps (Blender Cycles) or a grid of `LightProbe`s. Dynamic on WebGPU: `SSGINode`. In WebGL a full dynamic solution is rarely worth its price.

## Volumetric light
- March the view ray through the shadow map, 8 to 16 steps with per-pixel jitter, at quarter resolution, then depth-aware upsample. WebGPU: `GodraysNode`.
- Strength follows the air: `beta * phase(g ~ 0.76) * light * step`. In clear air it is almost nothing, in mist it is everything. Shafts at clear noon are the mark of an amateur scene.
- Fog that already adds unshadowed air light and a shaft pass count the same light twice: let one replace the other.
- Skip the pass whenever its largest possible value is below one 8-bit step.

## Emissive and lamps
- `emissive` makes a surface bright, it lights nothing. Pair it with a real light where the light should land, a decal or light map elsewhere.
- Keep proportions: by day a tail lamp barely beats sunlit paint; at night the same lamp dominates. Fix the lamp's radiance and let exposure do the rest.
- In three.js the number of lights is part of the shader. Turning a light on by `visible` or by adding it rebuilds **every lit material**. Keep a fixed pool and move `intensity` instead.
