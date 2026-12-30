import test from 'node:test';
import assert from 'node:assert/strict';
import { ROAD_TYRE, relaxSlip, tyreForce } from '../skills/realistic-3d-game-skill/assets/tyre.js';
import { createFixedLoop } from '../skills/realistic-3d-game-skill/assets/fixed-step.js';

const fy = (deg, load = 4000, k = 0) => -tyreForce(k, (deg * Math.PI) / 180, load).fy;

test('side force peaks near the stated slip angle and falls after it', () => {
  let best = 0;
  for (let d = 0; d <= 40; d += 0.1) if (fy(d) > fy(best)) best = d;
  assert.ok(Math.abs(best - 8) < 0.6, `peak at ${best.toFixed(1)} deg`);
  assert.ok(Math.abs(fy(best) - 4000 * ROAD_TYRE.muY) < 20, `peak ${fy(best)}`);
  assert.ok(fy(30) < 0.97 * fy(best) && fy(30) > 0.6 * fy(best));
});
test('twice the load gives less than twice the force', () => assert.ok(fy(8, 8000) < 1.95 * fy(8, 4000)));
test('braking takes side force away and the ellipse holds', () => {
  const pure = fy(8), both = tyreForce(-0.1, (8 * Math.PI) / 180, 4000);
  assert.ok(-both.fy < 0.85 * pure);
  assert.ok(Math.hypot(both.fx / ROAD_TYRE.muX, both.fy / ROAD_TYRE.muY) <= 4000 * 1.001);
});
test('no load, no force; no slip, no force', () => { assert.equal(tyreForce(0.1, 0.1, 0).fx, 0); assert.equal(tyreForce(0, 0, 4000).fy, 0); });
test('relaxation depends on distance, not on the step size', () => {
  const run = (dt) => { const s = { a: 0 }; for (let i = 0; i < Math.round(0.03 / dt); i++) relaxSlip(s, 0.1, 15, dt); return s.a; };
  assert.ok(Math.abs(run(0.001) - run(0.01)) < 1e-9);
  assert.ok(Math.abs(run(0.001) - 0.0632) < 0.0005);
});
test('the same second gives the same state at 30, 60 and 144 frames per second', () => {
  const run = (fps) => {
    let x = 0, v = 0, n = 0;
    const loop = createFixedLoop({ dt: 1 / 240, step: (dt) => { if (n++ < 240) { v += (-40 * x - 0.5 * v + 9) * dt; x += v * dt; } }, save: () => x, draw() {} });
    for (let i = 0; i < fps * 1.1; i++) loop.advance(1 / fps);
    return x;
  };
  assert.equal(run(30), run(60)); assert.equal(run(60), run(144));
});
test('a long stall does not run away', () => {
  const loop = createFixedLoop({ dt: 1 / 240, maxSteps: 24, step() {}, save: () => 0, draw: (a, b, k) => assert.ok(k >= 0 && k < 1) });
  assert.equal(loop.advance(10), 24); assert.ok(loop.advance(1 / 60) <= 5);
});
