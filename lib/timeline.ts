import gsap from "gsap";
import type { PartName } from "@/components/watch/parts";
import { CHAPTERS, TIMELINE_LENGTH, chapterStart } from "./chapters";
import { POS, Z } from "./mechanics/layout";
import { rig } from "./rig";

type Vars = gsap.TweenVars;

const at = (p: readonly [number, number], z: number) => ({ fx: p[0], fy: p[1], fz: z });

// Seconds of watch time that pass while scrolling through each scene.
const SPRING_LAPSE = 7 * 3600;
const TRAIN_LAPSE = 480;
const SLOW_BEATS = 1.9;
const TIME_RUN = SPRING_LAPSE + TRAIN_LAPSE + SLOW_BEATS + 5;

/** Setting that makes the hands read a given time once the film has run. */
const showing = (hours: number, minutes: number) => 720 + hours * 60 + minutes - TIME_RUN / 60;
const SET_FROM = showing(8, 0);
const SET_TO = showing(10, 8.6);

/**
 * The whole film as one paused GSAP timeline. One second of timeline is one
 * viewport of scrolling; ScrollTrigger scrubs it. Nothing here runs on its own
 * clock, so scrolling back rewinds everything exactly.
 */
export function createTimeline() {
  const tl = gsap.timeline({ paused: true, defaults: { ease: "sine.inOut" } });
  const S = chapterStart;

  const cam = (t: number, d: number, v: Vars) => tl.to(rig.camera, { duration: d, ...v }, t);
  const watch = (t: number, d: number, v: Vars) => tl.to(rig.watch, { duration: d, ...v }, t);
  const light = (t: number, d: number, v: Vars) => tl.to(rig.light, { duration: d, ...v }, t);
  const hall = (t: number, d: number, v: Vars) => tl.to(rig.hall, { duration: d, ...v }, t);
  const run = (t: number, d: number, v: Vars) => tl.to(rig.movement, { duration: d, ease: "none", ...v }, t);
  /** Bring parts home. */
  const fit = (t: number, d: number, ...names: PartName[]) =>
    names.forEach((n) => {
      tl.to(rig.parts[n], { fit: 1, duration: d, ease: "power1.inOut" }, t);
      // Once home there is nothing left to clear; the offset has no effect at fit = 1.
    });
  /** Swing parts out of the camera's way until they are needed. */
  const clear = (t: number, d: number, ...names: PartName[]) =>
    names.forEach((n, i) => tl.to(rig.parts[n], { clear: 1, duration: d, ease: "power1.inOut" }, t + i * 0.035));

  // Starting frame. fromTo-free: the timeline owns these values from t = 0.
  Object.assign(rig.camera, { fx: 0, fy: 0, fz: -6, dist: 17.5, az: -0.12, el: 0.02, roll: 0, fov: 30, shiftX: 0, shiftY: 0.13, bokeh: 2.2, sharp: 9 });
  Object.assign(rig.watch, { yaw: 0.72, pitch: 0.16, roll: 0.05, y: 0.35, drift: 1 });
  Object.assign(rig.light, { sun: 0.75, key: 0.75, fill: 0.35, rim: 1.1, env: 0.75, envTurn: -0.5, shafts: 0.9 });
  Object.assign(rig.hall, { reveal: 0, iris: 0.42, turn: 0 });
  Object.assign(rig.movement, { time: 0, rate: 0, free: 1, amplitude: 0, crownTurns: 0, crownPull: 0, rotor: 0, setMinutes: SET_FROM });
  for (const p of Object.values(rig.parts)) Object.assign(p, { fit: 0, clear: 0 });

  /* ---- 1. Suspended ------------------------------------------------ */
  cam(0, 2.1, { dist: 13, az: 0.14, el: 0.07, shiftY: 0.1, ease: "sine.out" });
  watch(0, 2.2, { yaw: 0.98, pitch: 0.12, roll: 0.02 });
  light(0, 2.2, { envTurn: 0.1, key: 1 });

  /* ---- 2. Assembly -------------------------------------------------- */
  let t = S.assembly;
  clear(
    t - 0.25, 0.8,
    "CaseBack", "Rotor", "BalanceCock", "HairSpring", "Balance", "ReverserWheel", "ReductionWheel", "ReverserPinion",
    "RatchetWheel", "CrownWheel", "BarrelBridge", "TrainBridge", "PalletFork", "EscapeWheel", "FourthWheel", "ThirdWheel", "CenterWheel",
    "BarrelArbor", "MainSpring", "Barrel", "Crown",
  );
  watch(t - 0.2, 1.5, { yaw: Math.PI - 0.5, pitch: 0.05, roll: 0, y: 0 });
  cam(t - 0.1, 1.4, { fz: 0, dist: 11.5, az: 0.08, el: 0.05, shiftX: 0.17, shiftY: 0, sharp: 3 });
  fit(t + 0.1, 0.95, "Case");
  fit(t + 0.45, 0.85, "MainPlate");
  watch(t + 1.3, 2.6, { yaw: Math.PI + 0.42, pitch: 0.16 });
  cam(t + 1.3, 1.0, { dist: 9.2, el: 0.12 });
  fit(t + 1.35, 0.7, "Barrel");
  fit(t + 1.6, 0.7, "MainSpring", "BarrelArbor");
  fit(t + 2.1, 0.6, "CenterWheel");
  fit(t + 2.45, 0.6, "ThirdWheel");
  fit(t + 2.8, 0.6, "FourthWheel");
  fit(t + 3.15, 0.6, "EscapeWheel");
  light(t, 3.6, { envTurn: 0.9, fill: 0.6 });

  /* ---- 3. Inside the movement ----------------------------------------- */
  t = S.movement;
  // Mainspring: seven hours pass in one screen of scrolling.
  cam(t - 0.35, 1.05, { ...at(POS.barrel, Z.barrel), dist: 4.6, az: -0.42, el: 0.34, fov: 28, shiftX: 0.16, bokeh: 3.4, sharp: 1.0 });
  watch(t - 0.3, 1.0, { yaw: Math.PI + 0.1, pitch: 0.06 });
  run(t + 0.15, 1.35, { time: SPRING_LAPSE, ease: "sine.inOut" });
  // Along the train, wheel by wheel, each one faster than the last.
  run(t + 1.5, 2.3, { time: SPRING_LAPSE + TRAIN_LAPSE });
  cam(t + 1.35, 0.85, { fx: 0.4, fy: -1.0, fz: Z.centerWheel, dist: 4.7, az: 0.2, el: 0.3, shiftX: -0.15 });
  cam(t + 2.2, 0.8, { ...at([1.6, -4.6], Z.thirdWheel), dist: 4.1, az: 0.42, el: 0.12 });
  watch(t + 1.3, 2.2, { yaw: Math.PI - 0.12, pitch: 0.12 });
  // The escape wheel, then the fork that will hold it back.
  cam(t + 3.05, 0.9, { ...at([-3.6, -3.6], Z.escapeWheel), dist: 3.3, az: -0.3, el: 0.24, shiftX: 0.17, sharp: 0.8 });
  fit(t + 3.55, 0.65, "PalletFork");
  light(t, 4.5, { envTurn: 1.7, key: 1.1 });

  /* ---- 4. Heartbeat ---------------------------------------------------- */
  t = S.heartbeat;
  cam(t - 0.35, 1.0, { ...at([-3.6, -1.6], -2), dist: 6.6, az: -0.12, el: 0.12, fov: 29, sharp: 1.5 });
  watch(t - 0.3, 1.2, { yaw: Math.PI + 0.24, pitch: 0.1 });
  fit(t - 0.05, 0.6, "TrainBridge");
  fit(t + 0.3, 0.65, "Balance", "HairSpring");
  fit(t + 0.62, 0.55, "BalanceCock");
  // First impulse. Slow motion: one second of watch time takes half a minute.
  run(t + 1.15, 0.12, { free: 0 });
  run(t + 1.2, 0.5, { amplitude: 1 });
  run(t + 1.2, 1.9, { time: SPRING_LAPSE + TRAIN_LAPSE + SLOW_BEATS });
  run(t + 1.25, 0.3, { rate: 0.035 });
  cam(t + 1.2, 0.95, { ...at([-4.6, -3.2], Z.escapeWheel), dist: 2.7, az: 0.45, el: 0.04, shiftX: -0.17, bokeh: 3.8, sharp: 0.75 });
  // Then up to full speed: six beats every second.
  run(t + 3.05, 0.5, { rate: 1 });
  run(t + 3.1, 1.2, { time: TIME_RUN });
  cam(t + 3.0, 1.0, { ...at([-1.0, 0], -2), dist: 10.4, az: 0.22, el: 0.16, shiftX: 0.2, bokeh: 2.6, sharp: 2.2, fov: 30 });
  watch(t + 2.9, 1.3, { yaw: Math.PI - 0.22, pitch: 0.04 });
  light(t, 4, { envTurn: 2.4 });

  /* ---- 5. Two ways to wind ------------------------------------------------ */
  t = S.winding;
  fit(t - 0.05, 0.65, "BarrelBridge");
  fit(t + 0.35, 0.5, "RatchetWheel");
  fit(t + 0.5, 0.5, "CrownWheel");
  tl.set(rig.movement, { crownPull: 0 }, t);
  fit(t + 0.65, 0.6, "Crown");
  cam(t - 0.1, 1.2, { ...at([6.4, 1.6], Z.ratchet), dist: 7.0, az: -0.36, el: 0.26, shiftX: 0.15, sharp: 1.8 });
  watch(t - 0.1, 1.2, { yaw: Math.PI + 0.2, pitch: 0.08 });
  run(t + 1.35, 1.35, { crownTurns: 8 });
  fit(t + 2.55, 0.45, "ReverserPinion", "ReductionWheel");
  fit(t + 2.75, 0.45, "ReverserWheel");
  fit(t + 2.95, 0.65, "Rotor");
  cam(t + 2.6, 1.1, { ...at([0, 0], Z.rotor), dist: 8.7, az: 0.28, el: 0.12, shiftX: -0.16, sharp: 2.4 });
  watch(t + 2.6, 1.6, { yaw: Math.PI - 0.16, pitch: 0.03 });
  run(t + 3.5, 1.55, { rotor: 1 });
  light(t, 4.8, { envTurn: 3.3 });

  /* ---- 6. The watch ---------------------------------------------------------- */
  t = S.reveal;
  fit(t - 0.05, 0.6, "CaseBack");
  cam(t - 0.1, 1.4, { fx: 0, fy: 0, fz: 0, dist: 11, az: 0, el: 0.04, shiftX: 0.16, sharp: 4 });
  watch(t + 0.25, 1.15, { yaw: Math.PI * 2 - 0.42, pitch: 0.1 });
  for (const n of ["Dial", "HourHand", "MinuteHand", "SecondHand", "Crystal", "CannonPinion", "MinuteWheel", "HourWheel"] as const) tl.set(rig.parts[n], { fit: 0 }, t);
  fit(t + 0.85, 0.4, "CannonPinion", "MinuteWheel");
  fit(t + 1.0, 0.4, "HourWheel");
  fit(t + 1.2, 0.6, "Dial");
  fit(t + 1.6, 0.5, "HourHand");
  fit(t + 1.78, 0.5, "MinuteHand");
  fit(t + 1.95, 0.5, "SecondHand");
  // Set the time with the crown pulled out, then push it home.
  run(t + 1.7, 0.25, { crownPull: 1, ease: "power2.out" });
  run(t + 2.3, 0.95, { setMinutes: SET_TO, ease: "sine.inOut" });
  run(t + 3.3, 0.18, { crownPull: 0, ease: "power2.in" });
  fit(t + 2.5, 0.65, "Crystal");
  fit(t + 1.5, 1.1, "StrapUpper", "StrapLower");
  watch(t + 1.5, 2.0, { yaw: Math.PI * 2 + 0.36, pitch: 0.06, drift: 0.6 });
  light(t + 0.4, 2.6, { envTurn: Math.PI * 2 + 0.12, key: 1.15, fill: 0.7 });

  // Macro across the dial while the hall wakes up behind it.
  cam(t + 3.3, 1.0, { ...at([2.6, -3.4], 3.4), dist: 4.1, az: -0.62, el: 0.3, fov: 26, shiftX: 0.06, bokeh: 4.2, sharp: 0.9 });
  cam(t + 4.3, 0.75, { ...at([-1.6, 2.4], 4), dist: 4.4, az: 0.5, el: 0.16 });
  light(t + 3.6, 1.6, { envTurn: Math.PI * 2 + 0.35, env: 0.8, sun: 1, shafts: 1.25, rim: 1.5 });
  hall(t + 3.7, 2.2, { reveal: 1, iris: 1, turn: Math.PI / 6 });

  // Pull back into the hall for the last frame.
  cam(t + 5.05, 1.35, { fx: 0, fy: 0, fz: 0, dist: 14.6, az: -0.02, el: -0.05, fov: 32, shiftX: 0, shiftY: 0.105, bokeh: 1.1, sharp: 16 });
  watch(t + 3.6, 2.8, { yaw: Math.PI * 2 - 0.34, pitch: 0.02, drift: 1 });

  // Pad to the exact scroll length.
  tl.set({}, {}, TIMELINE_LENGTH);
  if (process.env.NODE_ENV !== "production" && tl.duration() > TIMELINE_LENGTH + 1e-6)
    console.warn(`Timeline (${tl.duration()}) is longer than the page (${TIMELINE_LENGTH})`);
  return tl;
}

/** Still frames for visitors who prefer reduced motion, one or more per chapter. */
export const STILLS = [
  0,
  S("assembly", 1.1), S("assembly", 3.9),
  S("movement", 0.9), S("movement", 2.3), S("movement", 4.3),
  S("heartbeat", 0.95), S("heartbeat", 2.3), S("heartbeat", 4.1),
  S("winding", 1.3), S("winding", 3.7),
  S("reveal", 1.35), S("reveal", 3.5), S("reveal", 4.4),
  TIMELINE_LENGTH,
];

function S(id: (typeof CHAPTERS)[number]["id"], offset: number) {
  return chapterStart[id] + offset;
}
