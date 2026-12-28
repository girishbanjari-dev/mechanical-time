import { R } from "./layout";

/**
 * Mainspring geometry. A spring of fixed length and pitch is either coiled
 * tight on the arbor (wound) or pressed against the drum wall (run down).
 * The number of turns the barrel can make is the difference between the two.
 */
export const SPRING_PITCH = 0.16;
export const WOUND_TURNS = 16;

const woundOuter = R.springInner + SPRING_PITCH * WOUND_TURNS;
export const SPRING_LENGTH = Math.PI * WOUND_TURNS * (R.springInner + woundOuter);

/** Turns when lying against the wall: π·m·(2·R − p·m) = L */
export const RELAXED_TURNS = (() => {
  const b = 2 * R.springOuter;
  return (b - Math.sqrt(b * b - (4 * SPRING_PITCH * SPRING_LENGTH) / Math.PI)) / (2 * SPRING_PITCH);
})();

/** Total barrel turns available, and what that means in hours of running. */
export const DEVELOPMENT_TURNS = WOUND_TURNS - RELAXED_TURNS;
export const HOURS_PER_BARREL_TURN = 84 / 12;
export const POWER_RESERVE_HOURS = DEVELOPMENT_TURNS * HOURS_PER_BARREL_TURN;

/** Hairspring: 13 coils, the inner end turns with the balance. */
export const HAIRSPRING = { inner: 0.62, outer: 2.7, turns: 13 } as const;
