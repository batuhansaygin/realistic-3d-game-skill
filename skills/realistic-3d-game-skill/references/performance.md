# Performance: smooth first

60 fps is 16.7 ms, 120 fps is 8.3 ms, for everything. Players feel the **longest** frame, not the average.

## Measure
1. Quiet machine, fixed clock, weather, seed and camera. Laptop on mains.
2. `frameCost(renderer, draw)` in [frame-probe.js](../assets/frame-probe.js) waits for the GPU; `performance.now()` round `render()` alone measures only submission.
3. Alternate off / on / off / on. If two equal states differ as much as off and on, you measured nothing.
4. Record: median and worst frame, `renderer.info.render.calls`, triangles, `programs.length`, textures.
5. First visit too: browsers and drivers cache shaders, so the second run hides the stutter new players get. Test on a weak integrated GPU, at the real pixel ratio.

Which side is slow? Halve the resolution: much faster means pixels (post, overdraw, shadows, heavy materials). No change means CPU or vertices (draw calls, physics, garbage).

## Stutter
Usual causes, most common first:
1. **A shader program built while playing.** `watchLatePrograms()` names them. In three.js a program depends on light counts, shadow on / off, fog, environment, texture slots, `defines`, `onBeforeCompile` text, instancing, output colour space. Cures: put every light, effect and patch in place **before** `compileAsync`; dim lights with `intensity = 0` instead of `visible`; give patches a stable `customProgramCacheKey`; draw rare things (smoke, broken glass, rain, night lamps) once behind the loading screen, because some drivers finish the work only at the first real draw.
2. Texture upload at first sight: `renderer.initTexture()` during loading; KTX2.
3. Garbage: no `new` in the frame loop, reuse vectors, avoid closures and array methods there.
4. Changing MSAA samples or render target format in play rebuilds pipelines.
5. Rebuilding an environment map or a large geometry in one go: slice it over frames or use a worker.

## Cheaper pictures, about in order of gain
- Pixel ratio cap: 1.5 instead of 2 is 44 % fewer pixels.
- Fewer draw calls: merge, instance, batch, cull by cells. Shadow casters are drawn again: simplify them, update far cascades rarely.
- Opaque things front to back; the player's car or gun first, it covers much of the screen. A depth pre-pass pays off for heavy overlapping materials.
- Post effects at half or quarter resolution with depth-aware upsampling.
- Less overdraw in smoke, foliage and glass.
- Turn off whole features when their result is invisible (no rain, no rain pass).

## Quality levels
- Choose by measured frame time, not by GPU name. Step down after a sustained slow period, ignore single stalls and the time right after loading, and step up rarely.
- Weakest level: no post chain, one shadow map, scale 0.75, no MSAA. It must still look deliberate.
- Never let a quality level change physics, visibility of solid things or fairness.

## Page and battery
Drive the loop with `renderer.setAnimationLoop`, pause it when the canvas is off screen, clamp the time step after a pause, handle `webglcontextlost`. WebGPU helps with thousands of *different* objects, GPU culling and compute particles; for many copies of one mesh, instancing is as good.
