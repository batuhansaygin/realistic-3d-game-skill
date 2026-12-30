// Two measurements that decide whether an effect may stay: what one frame costs, and whether shaders are built while playing.

/** Median ms of one finished frame. `draw` must render one frame. The 1-pixel read waits for the GPU, so the time is real, not just submission. */
export function frameCost(renderer, draw, { frames = 60, rounds = 5 } = {}) {
  const gl = renderer.getContext(), px = new Uint8Array(4);
  const finish = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  for (let i = 0; i < 10; i++) draw();
  renderer.setRenderTarget(null); finish();
  const ms = [];
  for (let r = 0; r < rounds; r++) {
    const t = performance.now();
    for (let i = 0; i < frames; i++) { draw(); renderer.setRenderTarget(null); finish(); }
    ms.push((performance.now() - t) / frames);
  }
  ms.sort((a, b) => a - b);
  // Another tab, a build or a hot laptop makes the rounds differ. Then the number means nothing: free the machine and repeat.
  return { median: ms[rounds >> 1], min: ms[0], max: ms[rounds - 1], reliable: ms[rounds - 1] - ms[0] < 0.15 * ms[rounds >> 1] };
}

/** Call once when loading is over. `check()` returns the programs linked since: every one of them was a possible stutter. */
export function watchLatePrograms(renderer) {
  const known = new Set(renderer.info.programs.map((p) => p.cacheKey));
  return { check: () => renderer.info.programs.filter((p) => !known.has(p.cacheKey)).map((p) => ({ name: p.name, key: p.cacheKey.slice(0, 120) })) };
}

/** Builds every program before the first frame. Lights, fog, shadows and patches must already be in their final state. */
export async function compileAll(renderer, scene, camera) {
  const hidden = [];
  scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } }); // (hidden things would compile when they first appear)
  try { await renderer.compileAsync(scene, camera); } finally { for (const o of hidden) o.visible = false; }
}
