---
name: realistic-3d-game-skill
description: Make a 3D game or simulator look real, move right and stay smooth. Use when building, redesigning, reviewing or debugging real-time 3D (three.js / WebGL / WebGPU first, ideas carry to other engines) - lighting, HDRI sky, shadows, ambient occlusion, PBR materials, water, reflections, fog and light shafts, foliage, particles and smoke, windows, bloom, depth of field, motion blur, colour grading, procedural worlds, instancing, stutter and low fps, vehicle or character physics - or when someone says a scene looks flat, fake, plastic, cartoonish, floaty or laggy.
license: MIT
---

# Realistic 3D game skill

Three promises, in this order: **it runs smoothly, it behaves like the real thing, it looks like a photograph.** An effect that breaks an earlier promise is not finished, however good its still looks.

## How to work

1. **Look before you list.** Take stills of the running game: noon, low sun, overcast, night, rain if it exists, an interior, the player's usual camera. Check the clock, weather and seed really are what you think; half of all "missing effects" are a wrong test.
2. **Find out what is already there.** `node <this skill>/scripts/audit.mjs <project>` lists the techniques found in the source, with files. A match is a lead, not proof: open the file. Never add a second version of something that exists.
3. **Name the gap by what the eye sees**, not by technique: "the car floats", "trees are black against the sun", "windows are holes". Then pick from the table.
4. **Choose the three changes with the most picture per millisecond.** More at once cannot be judged.
5. **Set the budget first**: ms per frame, zero shader programs built after loading, memory. See [performance.md](references/performance.md).
6. **Build it behind a switch** whose "off" is exactly the old picture.
7. **Compare the same frame, off and on**, plus a short moving clip: noise, crawling and halos do not show in stills. Measure cost with [frame-probe.js](assets/frame-probe.js); a run marked unreliable is no result.
8. **Report** what you saw, the numbers with their spread, and what is still wrong. An estimate is called an estimate.

If the picture is flat, fix in this order: **light, exposure and tone curve, contact shadow, roughness, reflections, air, texture detail, then post effects.** Bloom never saved a badly lit scene.

## Which technique for which problem

Cost: `0` none per frame, `$` under about 0.3 ms, `$$` about 0.3 to 1.5 ms, `$$$` more. Rough classes for a desktop GPU at 1080p: measure your own.

| You see | Technique | Cost | Read |
|---|---|---|---|
| Light has no mood; metal looks grey | HDRI sky / environment map, one sun that matches it | `0` | [light](references/light.md) |
| Midday colours at sunset, distance as sharp as the foreground | atmospheric scattering, aerial perspective | `$` | light |
| Objects float | contact shadow, ambient occlusion | `$$` | light |
| Shadows blurred near, missing far, crawling | shadow map cascades, texel snapping, bias; soft shadows | `$$` | light |
| Shade is dead black or dead grey | bounced light: probes, light maps, tinted hemisphere | `0`-`$` | light |
| Air is empty in mist or dust | volumetric light | `$$` | light |
| Lamps look like painted stickers | emissive in real proportion, plus glare | `$` | light, [camera](references/camera.md) |
| Everything is plastic | PBR values, roughness variation before anything else | `0` | [surfaces](references/surfaces.md) |
| Surface is flat close up | normal map, detail map, parallax / displacement | `$` | surfaces |
| Tiling is visible | procedural noise, macro variation, second scale | `$` | surfaces |
| Leaves, skin, wax, cloth look like painted card | subsurface scattering / transmitted light: [leaf-light.js](assets/leaf-light.js) | `$` | surfaces |
| Windows are black holes | interior mapping: [window-rooms.js](assets/window-rooms.js) | `$` | surfaces |
| Water is blue paint | water shader: two normal layers, Fresnel, depth colour, foam | `$` | surfaces |
| Wet road or floor mirrors only the sky | planar reflection, SSR, or a local probe | `$$`-`$$$` | surfaces |
| Smoke is made of dots | particle system with eroding noise, lit, soft edges | `$$` | [world](references/world.md) |
| World is empty, or draws 5000 calls | procedural generation, instancing, level of detail | saves | world |
| Model looks low-end or shades wrongly | mesh preparation in Blender: bevels, normals, scale, UVs | `0` | world |
| Looks like a screenshot, not a photo | tone curve, colour grading, glare, lens falloff, dither | `$` | camera |
| Speed is not felt | motion blur by shutter time, camera work, near detail | `$$` | camera |
| Product shot, photo mode | depth of field, path tracing by accumulation | stills only | camera |
| It stutters | late shader builds, uploads, garbage | saves | [performance](references/performance.md) |
| It floats, jitters, differs per machine | fixed step, tyre and contact models: [fixed-step.js](assets/fixed-step.js), [tyre.js](assets/tyre.js) | CPU | [physics](references/physics.md) |

Read only the reference the problem points to. The code in `assets/` is small and dependency-free apart from three.js; [camera-chain.js](assets/camera-chain.js) is a complete post chain in the right order. Copy what you need into the project instead of importing from the skill folder.

## Rules that prevent most failures

- **One sun.** Sky disc, shadow light, reflections, fog glow and water glint share one direction and one colour.
- **Light in linear, look at the end.** Colour textures are sRGB, data textures (normal, roughness, AO) are not. Tone curve once, last.
- **Real units.** 1 unit = 1 m, real sizes, real speeds. Wrong scale makes shadows, blur, fog and physics wrong together.
- **Physical ranges.** Dielectric reflectance about 4 %. Charcoal is about 0.04 albedo, fresh snow about 0.85; nothing real is 0 or 1. Metalness is 0 or 1, rarely between.
- **Never tune one effect to hide another's error.** Raised ambient to rescue wrong exposure comes back at night.
- **Drawing never changes the simulation.** The physics gives the same result with rendering off.
- **Ask what the real thing does.** Look at photographs of the same subject in the same light, not at other games.
- **Do not invent facts.** An unmeasured grip value, height or colour is labelled as an estimate in the code.
