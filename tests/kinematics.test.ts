import assert from "node:assert/strict";
import { test } from "node:test";
import { ESCAPE_LINE, MODULE, POS, TEETH, pitchRadius, LEVER_HALF_ANGLE } from "../lib/mechanics/layout";
import { escapement, solveMovement } from "../lib/mechanics/kinematics";
import { UNSET_BY, startSecondsFor } from "../lib/mechanics/wallClock";
import { DEVELOPMENT_TURNS, POWER_RESERVE_HOURS } from "../lib/mechanics/spring";

const TAU = Math.PI * 2;
const near = (a: number, b: number, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ≈ ${b}`);
const turns = (key: "center" | "third" | "fourth" | "escape" | "barrel" | "hourHand" | "minuteHand" | "secondHand", s: number) => {
  const a = solveMovement({ time: 0 })[key] as number;
  const b = solveMovement({ time: s })[key] as number;
  return (b - a) / TAU;
};

test("centre wheel turns once an hour, clockwise from the dial", () => near(turns("center", 3600), -1));
test("fourth wheel turns once a minute and matches the seconds hand", () => {
  near(turns("fourth", 60), -1);
  near(turns("secondHand", 60), -1);
});
test("escape wheel turns once every five seconds, the other way", () => near(turns("escape", 5), 1));
test("barrel turns once in seven hours", () => near(turns("barrel", 7 * 3600), 1));
test("hour hand turns 12 times slower than the minute hand", () =>
  near(turns("minuteHand", 43200) / turns("hourHand", 43200), 12));
test("motion work gears give the same 12:1", () => {
  const a = solveMovement({ time: 0 });
  const b = solveMovement({ time: 3600 });
  near((b.hourWheel - a.hourWheel) / (b.hourHand - a.hourHand), 1);
});

test("every meshing pair sits at its pitch distance", () => {
  const T = TEETH;
  const pairs: [keyof typeof POS, keyof typeof POS, number, number, number][] = [
    ["barrel", "center", T.barrel, T.centerPinion, MODULE.barrel],
    ["center", "third", T.centerWheel, T.thirdPinion, MODULE.center],
    ["third", "fourth", T.thirdWheel, T.fourthPinion, MODULE.third],
    ["fourth", "escape", T.fourthWheel, T.escapePinion, MODULE.fourth],
    ["barrel", "crownWheel", T.ratchetWheel, T.crownWheel, MODULE.winding],
    ["barrel", "reduction", T.ratchetWheel, T.reductionPinion, MODULE.winding],
    ["reduction", "reverser", T.reductionWheel, T.reverserPinion, MODULE.reduction],
    ["reverser", "center", T.reverserWheel, T.rotorGear, MODULE.rotor],
    ["center", "minuteWheel", T.cannonPinion, T.minuteWheel, MODULE.motionA],
    ["center", "minuteWheel", T.hourWheel, T.minutePinion, MODULE.motionB],
  ];
  for (const [a, b, za, zb, m] of pairs) {
    const d = Math.hypot(POS[a][0] - POS[b][0], POS[a][1] - POS[b][1]);
    near(d, pitchRadius(za, m) + pitchRadius(zb, m), 1e-6);
  }
});

test("a tooth always meets a gap, at any moment", () => {
  for (const time of [0, 0.31, 7.77, 1234.5]) {
    const s = solveMovement({ time });
    const alpha = Math.atan2(POS.escape[1] - POS.fourth[1], POS.escape[0] - POS.fourth[0]);
    const frac = (x: number) => x - Math.floor(x);
    const fa = frac(((alpha - s.fourth) * TEETH.fourthWheel) / TAU);
    const fb = frac(((alpha + Math.PI - s.escape) * TEETH.escapePinion) / TAU);
    near(frac(fa + fb), 0.5, 1e-6);
  }
});

test("at rest between beats a tooth is on the locked stone and the lever leans into it", () => {
  for (const beat of [0, 1, 2, 7]) {
    const time = (beat + 0.5) / 6; // the balance is at the end of its swing
    const s = solveMovement({ time });
    near(Math.abs(s.lever), LEVER_HALF_ANGLE);
    const onStone = (a: number) => {
      const k = ((a - s.escape) * TEETH.escapeWheel) / TAU;
      return Math.abs(k - Math.round(k)) < 1e-6;
    };
    const plus = onStone(ESCAPE_LINE + Math.PI / 6);
    const minus = onStone(ESCAPE_LINE - Math.PI / 6);
    assert.ok(plus !== minus, "exactly one stone holds a tooth");
    // engaged stone must be the one that is closer to the escape wheel
    const depth = (sign: 1 | -1) => {
      const a = ESCAPE_LINE + (sign * Math.PI) / 6;
      const x = POS.escape[0] + 2.4 * Math.cos(a) - POS.pallet[0];
      const y = POS.escape[1] + 2.4 * Math.sin(a) - POS.pallet[1];
      const c = Math.cos(s.lever), n = Math.sin(s.lever);
      return Math.hypot(POS.pallet[0] + x * c - y * n - POS.escape[0], POS.pallet[1] + x * n + y * c - POS.escape[1]);
    };
    assert.ok(plus ? depth(1) < depth(-1) : depth(-1) < depth(1), `beat ${beat}: locked stone is deeper`);
  }
});

test("the escapement is continuous and reverses exactly", () => {
  let last = escapement(0).beats;
  for (let t = 0; t < 1; t += 0.0002) {
    const b = escapement(t).beats;
    assert.ok(b - last > -1e-9 && b - last < 0.35);
    last = b;
  }
  assert.deepEqual(solveMovement({ time: 3.21 }), solveMovement({ time: 3.21 }));
});

test("winding adds reserve; running spends it", () => {
  const base = solveMovement({ time: 0, storedTurns: 2 });
  assert.ok(solveMovement({ time: 0, storedTurns: 2, crownTurns: 3 }).reserveHours > base.reserveHours);
  assert.ok(solveMovement({ time: 0, storedTurns: 2, rotorTravel: 60 }).reserveHours > base.reserveHours);
  near(base.reserveHours - solveMovement({ time: 3600, storedTurns: 2 }).reserveHours, 1, 1e-3);
  assert.ok(DEVELOPMENT_TURNS > 6 && Math.round(POWER_RESERVE_HOURS) === 47);
});

test("once set, the hands show the real local time, however long the movement has run", () => {
  for (const [h, m, sec] of [[0, 0, 0], [10, 8, 36], [12, 0, 0], [23, 59, 59]])
    for (const time of [0.5 / 6, 25686 + 0.5 / 6, 90000 + 0.5 / 6]) {
      const now = new Date(2026, 11, 28, h, m, sec);
      const s = solveMovement({ time, startSeconds: startSecondsFor(1, time, now) });
      const face = (angle: number, lap: number) => (((-angle / TAU) % 1) + 1) % 1 * lap;
      // The hands move in ticks, so allow one beat either way.
      const off = (a: number, b: number, lap: number) => Math.min(Math.abs(a - b), lap - Math.abs(a - b));
      assert.ok(off(face(s.secondHand, 60), sec, 60) < 0.2);
      assert.ok(off(face(s.minuteHand, 60), m + sec / 60, 60) < 0.01);
      assert.ok(off(face(s.hourHand, 12), (h % 12) + m / 60 + sec / 3600, 12) < 0.001);
    }
  const now = new Date();
  near(startSecondsFor(1, 5, now) - startSecondsFor(0, 5, now), UNSET_BY);
});
