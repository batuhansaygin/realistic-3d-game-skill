// Physics at a constant step, drawing at whatever rate the screen has. Same inputs = same result on every machine.

/**
 * @param {{ dt?: number, maxSteps?: number, step: (dt: number) => void, save: () => any, draw: (previous: any, current: any, alpha: number) => void }} o
 *   step  advances the simulation; it must not read the clock, Math.random or anything the renderer owns
 *   save  returns a COPY of what the renderer needs (positions, rotations)
 *   draw  gets two states and alpha 0..1 between them: lerp positions, slerp rotations
 */
export function createFixedLoop({ dt = 1 / 240, maxSteps = 24, step, save, draw }) {
  let owed = 0, previous = save(), current = previous;
  return {
    /** Call once per animation frame with the seconds since the last one. Returns the number of steps taken. */
    advance(elapsed) {
      owed += Math.max(0, elapsed);
      let n = 0;
      while (owed >= dt && n < maxSteps) { previous = current; step(dt); current = save(); owed -= dt; n++; }
      if (owed >= dt) owed %= dt; // a long stall: the world runs late instead of spiralling to death
      draw(previous, current, owed / dt);
      return n;
    },
  };
}
