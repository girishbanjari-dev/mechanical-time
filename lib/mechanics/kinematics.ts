import {
  BALANCE_AMPLITUDE,
  BALANCE_HZ,
  BEATS_PER_SECOND,
  ESCAPE_LINE,
  LEVER_HALF_ANGLE,
  LIFT_HALF_ANGLE,
  POS,
  TEETH,
  type Vec2,
} from "./layout";
import { DEVELOPMENT_TURNS, HOURS_PER_BARREL_TURN } from "./spring";

const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * Angle of wheel b, given wheel a, so that a tooth of one always falls in a gap
 * of the other. Angles are counter-clockwise seen from the dial, and tooth 0 of
 * every wheel lies on its local +x axis.
 */
export function mesh(thetaA: number, posA: Vec2, za: number, posB: Vec2, zb: number): number {
  const alpha = Math.atan2(posB[1] - posA[1], posB[0] - posA[0]);
  return alpha + Math.PI - Math.PI / zb + (za / zb) * (alpha - thetaA);
}

export interface MovementInput {
  /** Seconds of running time. May go backwards. */
  time: number;
  /** 0 = regulated by the escapement, 1 = train spins freely. */
  free?: number;
  /** Balance swing, 0–1 of full amplitude. */
  amplitude?: number;
  /** Turns of the crown by hand, always winding forwards. */
  crownTurns?: number;
  /** Rotor position in radians. */
  rotor?: number;
  /** Total distance the rotor has swung, in radians, both directions counted. */
  rotorTravel?: number;
  /** Turns already stored in the mainspring at time 0. */
  storedTurns?: number;
  /** Seconds after midnight shown at time 0. */
  startSeconds?: number;
}

export interface MovementState {
  balance: number;
  lever: number;
  escape: number;
  fourth: number;
  third: number;
  center: number;
  barrel: number;
  ratchet: number;
  crownWheel: number;
  stem: number;
  reduction: number;
  reverserPinion: number;
  reverser: number;
  rotor: number;
  hourHand: number;
  minuteHand: number;
  secondHand: number;
  minuteWheel: number;
  hourWheel: number;
  /** 0–1, how tightly the mainspring is coiled. */
  wound: number;
  reserveHours: number;
  /** Beats counted since time 0. */
  beats: number;
}

/**
 * Which way the lever leans when the stone on the +30° side is locked. Found
 * from the geometry: the turn that carries that stone toward the escape wheel.
 */
const LEVER_SIGN = (() => {
  const a = ESCAPE_LINE + Math.PI / 6;
  const stone: Vec2 = [POS.escape[0] + 2.4 * Math.cos(a), POS.escape[1] + 2.4 * Math.sin(a)];
  const rx = stone[0] - POS.pallet[0];
  const ry = stone[1] - POS.pallet[1];
  // velocity for +1 rad/s is (-ry, rx); negative radial component = going deeper
  return -ry * Math.cos(a) + rx * Math.sin(a) < 0 ? 1 : -1;
})();

const smooth = (x: number) => x * x * (3 - 2 * x);

/** The escapement: counts beats and gives lever and balance positions. */
export function escapement(time: number, free = 0, amplitude = 1) {
  const phase = time * BEATS_PER_SECOND;
  const beat = Math.round(phase);
  const swing = BALANCE_AMPLITUDE * amplitude;
  const parity = ((beat % 2) + 2) % 2 === 0 ? 1 : -1;
  // Position within this passage through centre, -1 (contact) … +1 (release)
  const u = clamp((swing * Math.sin(Math.PI * (phase - beat))) / LIFT_HALF_ANGLE, -1, 1);
  const stepped = beat - 0.5 + smooth((u + 1) / 2);
  const count = stepped + (phase - stepped) * free;
  const direction = parity * LEVER_SIGN;
  return {
    beats: count,
    // Even count + ½ → the +30° stone is holding a tooth.
    lever: direction * -u * LEVER_HALF_ANGLE * (1 - free),
    // Fork and impulse pin push against each other, so they turn opposite ways.
    balance: direction * swing * Math.sin(Math.PI * (phase - beat)),
  };
}

const BEAT_ANGLE = Math.PI / TEETH.escapeWheel;

export function solveMovement(input: MovementInput): MovementState {
  const {
    time,
    free = 0,
    amplitude = 1,
    crownTurns = 0,
    rotor = 0,
    rotorTravel = 0,
    storedTurns = 0,
    startSeconds = 0,
  } = input;
  const T = TEETH;
  const esc = escapement(time, free, amplitude);

  // At count = -½ (just before beat 0) the lever leans so the −30° side is free
  // and a tooth rests on the +30° stone; each beat moves the wheel half a tooth.
  const escape = ESCAPE_LINE + Math.PI / 6 + BEAT_ANGLE * (esc.beats + 0.5);

  // The train, solved outward from the escape wheel that paces it.
  const fourth = mesh(escape, POS.escape, T.escapePinion, POS.fourth, T.fourthWheel);
  const third = mesh(fourth, POS.fourth, T.fourthPinion, POS.third, T.thirdWheel);
  const center = mesh(third, POS.third, T.thirdPinion, POS.center, T.centerWheel);
  const barrel = mesh(center, POS.center, T.centerPinion, POS.barrel, T.barrel);

  // Winding. The crown and the rotor both end at the ratchet wheel.
  const manual = crownTurns * TAU * (T.windingPinion / T.ratchetWheel);
  const auto =
    rotorTravel *
    (T.rotorGear / T.reverserWheel) *
    (T.reverserPinion / T.reductionWheel) *
    (T.reductionPinion / T.ratchetWheel);
  const ratchet = manual + auto;
  const crownWheel = mesh(ratchet, POS.barrel, T.ratchetWheel, POS.crownWheel, T.crownWheel);
  const reduction = mesh(ratchet, POS.barrel, T.ratchetWheel, POS.reduction, T.reductionPinion);
  const reverserPinion = mesh(reduction, POS.reduction, T.reductionWheel, POS.reverser, T.reverserPinion);
  const reverser = mesh(rotor, POS.center, T.rotorGear, POS.reverser, T.reverserWheel);

  // Hands ride on the train; their mounting angle is what "setting" changes.
  const elapsed = esc.beats / BEATS_PER_SECOND;
  const shown = startSeconds + elapsed;
  const minuteHand = (-TAU * shown) / 3600;
  const hourHand = minuteHand / 12;
  const secondHand = (-TAU * shown) / 60;
  const minuteWheel = mesh(minuteHand, POS.center, T.cannonPinion, POS.minuteWheel, T.minuteWheel);
  const hourWheel = mesh(minuteWheel, POS.minuteWheel, T.minutePinion, POS.center, T.hourWheel);

  const barrelTurns = elapsed / 3600 / HOURS_PER_BARREL_TURN;
  const stored = clamp(storedTurns + ratchet / TAU - barrelTurns, 0, DEVELOPMENT_TURNS);

  return {
    balance: esc.balance,
    lever: esc.lever,
    escape,
    fourth,
    third,
    center,
    barrel,
    ratchet,
    crownWheel,
    stem: crownTurns * TAU,
    reduction,
    reverserPinion,
    reverser,
    rotor,
    hourHand,
    minuteHand,
    secondHand,
    minuteWheel,
    hourWheel,
    wound: stored / DEVELOPMENT_TURNS,
    reserveHours: stored * HOURS_PER_BARREL_TURN,
    beats: esc.beats,
  };
}

export { BALANCE_HZ };
