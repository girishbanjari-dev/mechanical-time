/**
 * The movement: the single source of truth for the movement.
 *
 * Tooth counts, wheel positions and heights live here and nowhere else. The
 * model builder cuts the gears from these numbers and the kinematics solver
 * turns them, so what meshes on paper also meshes on screen.
 *
 * Units are millimetres. The origin is the centre of the movement and +z points
 * at the dial. Wheels sit behind the main plate at negative z ("h" = -z).
 */

export type Vec2 = readonly [number, number];

const polar = (o: Vec2, r: number, deg: number): Vec2 => [
  o[0] + r * Math.cos((deg * Math.PI) / 180),
  o[1] + r * Math.sin((deg * Math.PI) / 180),
];

/** Where two circles cross, on the chosen side of the line a→b. */
export function circleCross(a: Vec2, ra: number, b: Vec2, rb: number, side: 1 | -1): Vec2 {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.hypot(dx, dy);
  const t = (ra * ra - rb * rb + d * d) / (2 * d);
  const s = Math.sqrt(Math.max(0, ra * ra - t * t)) * side;
  return [a[0] + (dx * t - dy * s) / d, a[1] + (dy * t + dx * s) / d];
}

/** Beats per hour. 21,600 is 3 Hz: six ticks a second. */
export const BEATS_PER_HOUR = 21600;
export const BEATS_PER_SECOND = BEATS_PER_HOUR / 3600;
export const BALANCE_HZ = BEATS_PER_SECOND / 2;
export const BALANCE_AMPLITUDE = (270 * Math.PI) / 180;
/** Half the arc of balance swing during which the lever is in contact. */
export const LIFT_HALF_ANGLE = (26 * Math.PI) / 180;
/** Half the total swing of the pallet lever. */
export const LEVER_HALF_ANGLE = (5 * Math.PI) / 180;

export const TEETH = {
  barrel: 84,
  centerPinion: 12,
  centerWheel: 80,
  thirdPinion: 10,
  thirdWheel: 75,
  fourthPinion: 10,
  fourthWheel: 96,
  escapePinion: 8,
  escapeWheel: 15,
  // keyless works and winding
  windingPinion: 18,
  crownWheel: 30,
  ratchetWheel: 48,
  rotorGear: 24,
  reverserWheel: 44,
  reverserPinion: 12,
  reductionWheel: 40,
  reductionPinion: 8,
  // motion work under the dial
  cannonPinion: 12,
  minuteWheel: 36,
  minutePinion: 10,
  hourWheel: 40,
} as const;

/** Module (pitch diameter / teeth) of each meshing pair. */
export const MODULE = {
  barrel: 0.135,
  center: 0.1,
  third: 0.085,
  fourth: 0.068,
  winding: 0.17,
  rotor: 0.1,
  reduction: 0.1,
  motionA: 0.1,
  motionB: 0.096,
} as const;

export const pitchRadius = (teeth: number, module: number) => (teeth * module) / 2;
const span = (a: number, b: number, m: number) => ((a + b) * m) / 2;

const center: Vec2 = [0, 0];
const barrel = polar(center, span(TEETH.barrel, TEETH.centerPinion, MODULE.barrel), 50);
/** The fourth wheel sits at 6 o'clock because it carries the small seconds hand. */
const fourth: Vec2 = [0, -6.2];
const third = circleCross(
  center,
  span(TEETH.centerWheel, TEETH.thirdPinion, MODULE.center),
  fourth,
  span(TEETH.thirdWheel, TEETH.fourthPinion, MODULE.third),
  1,
);
const escape = polar(fourth, span(TEETH.fourthWheel, TEETH.escapePinion, MODULE.fourth), 150);

export const ESCAPE_RADIUS = 2.4;
/** Direction of the straight-line lever escapement: escape → pallet → balance. */
export const ESCAPE_LINE = (135 * Math.PI) / 180;
/** The pallet stones sit where tangents to the escape wheel meet: 60° apart. */
const pallet = polar(escape, ESCAPE_RADIUS / Math.cos(Math.PI / 6), 135);
const balance = polar(escape, 6.4, 135);

const crownWheel = (() => {
  // On the stem's axis (y = 0), as far from the barrel as the teeth allow.
  const d = span(TEETH.ratchetWheel, TEETH.crownWheel, MODULE.winding);
  return [barrel[0] + Math.sqrt(d * d - barrel[1] * barrel[1]), 0] as Vec2;
})();

const reverser: Vec2 = polar(center, span(TEETH.rotorGear, TEETH.reverserWheel, MODULE.rotor), 135);
const reduction = circleCross(
  reverser,
  span(TEETH.reverserPinion, TEETH.reductionWheel, MODULE.reduction),
  barrel,
  span(TEETH.ratchetWheel, TEETH.reductionPinion, MODULE.winding),
  1,
);
const minuteWheel = polar(center, span(TEETH.cannonPinion, TEETH.minuteWheel, MODULE.motionA), 20);

export const POS = {
  center,
  barrel,
  third,
  fourth,
  escape,
  pallet,
  balance,
  crownWheel,
  reverser,
  reduction,
  minuteWheel,
} as const;

/** Radius at which the balance's impulse pin meets the fork. */
export const IMPULSE_RADIUS = 0.8;

export const R = {
  movement: 13.5,
  dial: 15.7,
  caseInner: 16,
  case: 20,
  balance: 4.35,
  drum: 5.35,
  springInner: 1.25,
  springOuter: 5.1,
  rotor: 12.9,
} as const;

/** Heights along the watch's axis (z), dial side positive. */
export const Z = {
  plate: 0,
  centerWheel: -0.55,
  thirdWheel: -1.35,
  escapeWheel: -1.25,
  fourthWheel: -2.05,
  barrel: -1.85,
  barrelTeeth: -2.35,
  trainBridge: -3.0,
  balance: -3.0,
  hairspring: -3.65,
  balanceCock: -4.3,
  barrelBridge: -3.0,
  ratchet: -3.55,
  reductionWheel: -4.0,
  reverserWheel: -4.35,
  rotor: -5.2,
  stem: -1.75,
  motionWork: 1.5,
  dial: 2.8,
  hourHand: 3.75,
  minuteHand: 4.15,
  secondHand: 3.35,
  crystal: 5.2,
  caseBack: -6.7,
} as const;
