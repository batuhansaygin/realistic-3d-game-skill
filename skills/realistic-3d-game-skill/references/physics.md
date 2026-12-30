# Physics: behaves like the real thing

## The loop
- Constant step, drawing interpolated between the last two states: [fixed-step.js](../assets/fixed-step.js). Rigid bodies 60 to 120 Hz, vehicles with stiff tyres and dampers 240 to 1000 Hz.
- Semi-implicit Euler (velocity first, then position) as the default. Very stiff springs: smaller step or implicit damping.
- Deterministic: own seeded random stream, no clock, no reading back from the renderer, inputs recorded per step. Then replay, rewind, ghosts and bug reports work, and a test can compare two runs bit for bit.
- Drawing may lag or drop frames; the simulation's result may not change.

## Not floaty
- Real scale and 9.81 m/s2. Slow falling is almost always a scale error: a 10 m tall "human" falls in slow motion.
- Contact needs stiffness and friction that depends on load. Resolve penetration by speed limits, not teleporting.
- Fast objects need continuous collision, or a sweep.
- Limit how fast the *player's input* moves controls (feet and hands take 0.1 to 0.3 s), instead of damping the result.

## Vehicles
Forces come only from the tyres, gravity and the air. Never turn the car directly.

1. **Load per wheel**: static weight, longitudinal transfer `m a h / wheelbase`, lateral transfer split front / rear by roll stiffness, plus downforce. This decides understeer and oversteer.
2. **Tyre** ([tyre.js](../assets/tyre.js) is a compact model with class estimates): peak, then a fall; force grows less than load; braking and cornering share one budget; force builds over a distance rolled (0.2 to 0.7 m), which keeps low speed stable.
3. **Slip**: slip ratio from wheel speed against road speed, slip angle from the contact point's velocity. Integrate each wheel's spin with engine, brake and tyre torque.
4. **Suspension**: body frequency about 1.0 to 1.5 Hz for a road car, 2 to 3 Hz for a track car, more with downforce; damping ratio about 0.3 comfortable to 0.7 firm.
5. **Drivetrain**: torque curve x gear x final drive x efficiency; differential type changes corner exit; shifts take time.
6. **Air**: `0.5 rho Cd A v^2`. Check top speed by power balance and 0-100 by traction.

Typical peak friction on dry asphalt (estimates by class): eco road tyre 0.9, sport 1.05, semi-slick 1.25, slick 1.5 and more. Wet: about 0.6 to 0.8 of dry, far less in standing water.

## Characters
Capsule plus ground probe, acceleration-limited movement, coyote time and jump buffering for feel. Feet planted by IK; step length tied to speed, or they skate.

## Proving it
- Checks with a known answer: free fall, braking distance `v^2 / (2 mu g)`, steady cornering `v^2 / r <= mu g`, top speed, energy that never grows by itself.
- Compare with published figures or logged data and print the residual. "Feels right" is not a result.
- Never fix a wrong lap time or jump height with a hidden multiplier. Find the wrong input.
- Arcade is a valid choice: make it openly, in tuning values separate from the physical model.
