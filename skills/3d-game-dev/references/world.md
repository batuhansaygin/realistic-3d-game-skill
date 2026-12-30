# World: meshes, instancing, generation, particles

## Meshes and Blender
- Apply scale and rotation, 1 unit = 1 m, origin where the object stands or turns. Export glTF 2.0 (`.glb`).
- No real edge is perfectly sharp. A 1 to 3 mm bevel with weighted normals catches a highlight, and that line is what reads as "real".
- Dark smears on flat panels are bad normals, not bad light: mark sharp edges, use weighted normals.
- Separate what moves (wheels, doors, wipers, lamps) into named nodes with correct pivots. Merge what never moves and shares a material.
- Bake high detail into normal and occlusion maps. Clean: no doubled faces, no hidden interior nobody will see.
- `gltf-transform` for meshopt / Draco, KTX2, deduplication. Check the result against the original by eye.

## Instancing and level of detail
- Same mesh many times: `InstancedMesh`. Different meshes, one material: `BatchedMesh`. Aim for hundreds of draw calls, not thousands.
- Split instances into world cells so they can be culled; one mesh over the whole map is always drawn. Remember to call `computeBoundingSphere()` after setting matrices.
- LOD by size on screen, not distance alone. Hide the switch with a dithered cross-fade. Far trees are cards baked from the near model under the same light, or the change shows.
- Ground: tiles, never one mesh for the whole world.

## Procedural generation
- Seeded generator per cell, so the same place is the same every time and on every machine. Never `Math.random()` for anything the player can collide with.
- Natural spacing: Poisson-disc or jittered grid, then rules (slope, water, distance to road), then clusters. Uniform random looks artificial.
- Vary scale by +-15 %, rotation and tint. Three good models with variation beat ten with none.
- What is drawn and what is solid come from the same data.

## Particles, smoke, spray
- "Dots" come from round sprites with a constant shape. Make a puff **erode**: compare a noise texture with an age threshold, so it breaks into wisps instead of fading evenly.
- Motion is physics: birth velocity decays towards the wind (drag), hot gas rises, turbulence grows with age, size grows with the square root of time.
- Light it: sphere normal from the sprite, wrapped sun term, own shadow on the far side. Smoke in shade is not white.
- Soft edges: fade where the sprite's depth meets the scene's depth, and close to the camera.
- Sort back to front for ordinary blending. Premultiplied alpha lets fire (additive) and smoke (over) share one draw.
- Fixed pool, no allocation per frame, motion in the vertex shader from birth data. Overdraw is the cost: fewer, larger, better puffs. Draw thick smoke at half resolution.
- Different things behave differently: tyre smoke is dense and low, steam vanishes within metres, exhaust is thin and fast, dust hangs and falls.
