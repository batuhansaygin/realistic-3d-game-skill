// A compact combined-slip tyre: peak, fall after the peak, less grip per newton at high load, delay in distance rolled.
// The numbers are class estimates of a road tyre. Replace them with data before calling the result realistic.
export const ROAD_TYRE = {
  muX: 1.05, muY: 1.0,           // peak grip at the reference load
  loadRef: 4000, loadSens: 0.08, // N; share of grip lost when the load doubles
  slipPeakX: 0.10,               // slip ratio at the peak
  slipPeakY: 0.14,               // rad (8 deg), slip angle at the peak
  C: 1.45, E: -0.2,              // shape: C sets how much is left far past the peak
  relax: 0.45,                   // m rolled until ~63 % of the force is there
};

const B = (C, E) => { // stiffness that puts the peak of the curve at slip 1
  let b = 1;
  for (let i = 0; i < 60; i++) b += (Math.tan(Math.PI / (2 * C)) - (b - E * (b - Math.atan(b)))) * 0.5;
  return b;
};
const curve = (s, C, E, b) => { const x = b * s; return Math.sin(C * Math.atan(x - E * (x - Math.atan(x)))); };

/** slipRatio (wheel speed / road speed - 1), slipAngle in rad, load in N -> { fx, fy } in N. fy opposes the slip angle. */
export function tyreForce(slipRatio, slipAngle, load, t = ROAD_TYRE) {
  if (load <= 0) return { fx: 0, fy: 0 };
  const sx = slipRatio / t.slipPeakX, sy = Math.tan(slipAngle) / t.slipPeakY;
  const s = Math.hypot(sx, sy);
  if (s < 1e-9) return { fx: 0, fy: 0 };
  const grip = 1 - t.loadSens * Math.log2(load / t.loadRef);          // a doubled load never doubles the force
  const f = curve(s, t.C, t.E, (t.b ??= B(t.C, t.E))) * load * grip;
  return { fx: f * t.muX * (sx / s), fy: -f * t.muY * (sy / s) };     // one ellipse for both directions: braking costs cornering
}

/** Force builds up over distance, not time. `state` holds the lagged slip angle. Stable at any step size. */
export function relaxSlip(state, slipAngle, speed, dt, t = ROAD_TYRE) {
  return (state.a += (slipAngle - state.a) * (1 - Math.exp((-Math.abs(speed) * dt) / t.relax)));
}
