import * as THREE from "three";
import {
  ESCAPE_RADIUS,
  IMPULSE_RADIUS,
  MODULE as M,
  POS,
  R,
  TEETH as T,
  Z,
  type Vec2,
} from "../../lib/mechanics/layout";
import {
  crease,
  cylinder,
  disc,
  escapeWheelShape,
  gear,
  gearOutline,
  merge,
  move,
  outward,
  pinion,
  planarUV,
  plate,
  polygon,
  sdf,
  traceSDF,
  tube,
  turn,
} from "./shapes";

type G = THREE.BufferGeometry;

export interface Part {
  name: string;
  /** Pivot, in millimetres, in the assembled watch. */
  at: [number, number, number];
  /** Geometry by material name, relative to the pivot. */
  meshes: Record<string, G>;
}

const TAU = Math.PI * 2;
const sub = (a: Vec2, b: Vec2): Vec2 => [a[0] - b[0], a[1] - b[1]];
const dir = (deg: number, r: number): Vec2 => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r];

/* ---- small hardware ------------------------------------------------ */

/** Slotted screw, head at z = 0 facing -z (toward the case back). */
function screw(x: number, y: number, z: number, r = 0.55, angle = 0) {
  const gap = r * 0.13;
  const half = (s: 1 | -1) => {
    const sh = new THREE.Shape();
    const a = Math.asin(gap / r);
    sh.absarc(0, 0, r, s > 0 ? a : Math.PI + a, s > 0 ? Math.PI - a : TAU - a, false);
    sh.closePath();
    return plate(sh, { thickness: 0.22, bevel: 0.05, segments: 2, curveSegments: 14 });
  };
  const g = merge([half(1), half(-1), cylinder(r * 0.96, 0.08, 0.3, 24, 0.02)]);
  g.rotateZ(angle);
  return move(g, x, y, z);
}

/** Synthetic ruby bearing with a dished oil sink, facing -z. */
function jewel(x: number, y: number, z: number, r = 0.5) {
  return move(
    turn(
      [
        [0.09, 0.16],
        [0.09, -0.02],
        [r * 0.55, -0.1],
        [r * 0.9, -0.12],
        [r, -0.06],
        [r, 0.16],
        [0.09, 0.16],
      ],
      28,
      50,
    ),
    x,
    y,
    z,
  );
}
const chaton = (x: number, y: number, z: number, r = 0.5) => move(tube(r, r + 0.22, -0.1, 0.12, 36, 0.05), x, y, z);

const arbor = (r: number, z0: number, z1: number) => cylinder(r, z0, z1, 20, 0.03);

/* ---- plates and bridges -------------------------------------------- */

function mainPlate(): Part {
  const holes: [number, number, number][] = [
    [0, 0, 0.75],
    [...POS.third, 0.5],
    [...POS.fourth, 0.5],
    [...POS.escape, 0.45],
    [...POS.pallet, 0.4],
    [...POS.balance, 0.65],
    [...POS.barrel, 0.9],
  ];
  const body = plate(disc(R.movement, holes), { thickness: 1.1, bevel: 0.09, segments: 2, curveSegments: 120 });
  move(body, 0, 0, 0.6);
  const jewels = [POS.third, POS.fourth, POS.escape].map((p) => jewel(...p, 0.12, 0.45));
  jewels.push(jewel(...POS.pallet, 0.12, 0.35), jewel(...POS.balance, 0.12, 0.6));
  const step = tube(12.9, 13.5, -0.32, 0.1, 120, 0.05);
  const feet = [
    [9.9, 8.1],
    [-2.6, 11.9],
    [11.6, -5.1],
    [6.6, -10.6],
    [-6.4, -10.7],
    [-11.7, 4.6],
  ].map(([x, y]) => cylinder(0.55, -0.35, 0.2, 24).translate(x, y, 0));
  return { name: "MainPlate", at: [0, 0, 0], meshes: { PlateSteel: merge([body, step, ...feet]), Ruby: merge(jewels) } };
}

const inMovement = sdf.circle(0, 0, 12.7);

/** Covers the centre wheel and frames the barrel, leaving the mainspring in view. */
function barrelBridge(): Part {
  const b = POS.barrel;
  const field = sdf.cut(
    0.5,
    sdf.and(
      inMovement,
      sdf.union(
        2.2,
        sdf.circle(b[0], b[1], 6.5),
        sdf.arm([-2.9, 11], [b[0], b[1] + 3], 1.6, 2.4),
        sdf.arm([12, -4.6], [9, 1], 1.5, 3),
        sdf.circle(POS.crownWheel[0], POS.crownWheel[1], 3.1),
        sdf.arm([0, 0], [b[0] - 3.4, b[1] - 3.4], 1.35, 2),
      ),
    ),
    sdf.circle(b[0], b[1], 4.72),
  );
  const shapes = traceSDF(field, 13.5);
  // Three slender arms carry the barrel arbor's upper bearing.
  const spider = traceSDF(
    sdf.cut(
      0.1,
      sdf.union(
        0.7,
        sdf.circle(b[0], b[1], 1.05),
        ...[95, 215, 335].map((a) => {
          const e = dir(a, 5.1);
          return sdf.arm(b, [b[0] + e[0], b[1] + e[1]], 0.3, 0.42);
        }),
      ),
      sdf.circle(b[0], b[1], 0.5),
    ),
    13.5,
  );
  const body = plate(shapes, { thickness: 0.62, bevel: 0.13, segments: 2 });
  const arms = move(plate(spider, { thickness: 0.3, bevel: 0.07 }), 0, 0, 0.12);
  const feet: Vec2[] = [
    [-2.6, 11.9 - 0.7],
    [11.55, -5.0],
    [10.2, 7.2],
  ];
  const posts = feet.map(([x, y]) => cylinder(0.7, 0.3, 2.95, 24).translate(x, y, 0));
  const screws = feet.map(([x, y], i) => screw(x * 0.985, y * 0.985, -0.34, 0.62, 0.5 + i * 1.3));
  return {
    name: "BarrelBridge",
    at: [0, 0, Z.barrelBridge],
    meshes: {
      BridgeSteel: merge([body, arms, ...posts]),
      BluedSteel: merge(screws),
      Ruby: jewel(0, 0, -0.28, 0.55),
      Gold: chaton(0, 0, -0.3, 0.55),
    },
  };
}

/** One finger for each arbor: third, fourth and escape. */
function trainBridge(): Part {
  const { third, fourth, escape } = POS;
  const a: Vec2 = [6.5, -10.2];
  const c: Vec2 = [-6.3, -10.3];
  const field = sdf.and(
    inMovement,
    sdf.union(
      1.6,
      sdf.arm(a, third, 1.35, 0.85),
      sdf.arm([1.6, -11.6], fourth, 1.5, 0.95),
      sdf.arm(c, escape, 1.3, 0.8),
      sdf.arm(a, [1.6, -11.6], 1.35, 1.3),
      sdf.arm([1.6, -11.6], c, 1.3, 1.3),
    ),
  );
  const body = plate(traceSDF(field, 13.5), { thickness: 0.55, bevel: 0.13, segments: 2 });
  const posts = [a, c].map(([x, y]) => cylinder(0.7, 0.2, 2.95, 24).translate(x, y, 0));
  const seats: Vec2[] = [third, fourth, escape];
  return {
    name: "TrainBridge",
    at: [0, 0, Z.trainBridge],
    meshes: {
      BridgeSteel: merge([body, ...posts]),
      BluedSteel: merge([screw(...a, -0.3, 0.62, 0.9), screw(...c, -0.3, 0.62, 2.2), screw(1.7, -11.4, -0.3, 0.45, 0.2)]),
      Ruby: merge(seats.map((p) => jewel(...p, -0.24, 0.42))),
      Gold: merge(seats.map((p) => chaton(...p, -0.26, 0.42))),
    },
  };
}

function balanceCock(): Part {
  const L = POS.balance;
  const foot: Vec2 = [-9.6, 7.6];
  const field = sdf.and(
    inMovement,
    sdf.union(1.8, sdf.arm(foot, [-9.0, 4.2], 1.9, 1.15), sdf.arm([-9.0, 4.2], L, 1.15, 0.95), sdf.circle(L[0], L[1], 1.35)),
  );
  const body = plate(traceSDF(field, 13.5), { thickness: 0.6, bevel: 0.14, segments: 2 });
  const spring = traceSDF(
    sdf.cut(
      0.05,
      sdf.union(0.2, sdf.circle(L[0], L[1], 1.0), sdf.arm(L, [L[0] + 0.3, L[1] + 1.35], 0.2)),
      sdf.circle(L[0], L[1], 0.68),
    ),
    13.5,
    0.04,
  );
  return {
    name: "BalanceCock",
    at: [0, 0, Z.balanceCock],
    meshes: {
      BridgeSteel: merge([body, cylinder(0.95, 0.2, 4.25, 28).translate(...foot, 0)]),
      BluedSteel: screw(foot[0] + 0.15, foot[1] - 0.2, -0.33, 0.72, 1.1),
      Ruby: jewel(...L, -0.27, 0.62),
      Gold: merge([plate(spring, { thickness: 0.12, bevel: 0.03 }).translate(0, 0, -0.38), chaton(...L, -0.27, 0.62)]),
    },
  };
}

/* ---- going train ---------------------------------------------------- */

function barrel(): Part {
  const teeth = plate(
    (() => {
      const s = polygon(
        // toothed ring, open in the middle so the spring stays visible
        gearRing(T.barrel, M.barrel),
      );
      s.holes.push(new THREE.Path().absarc(0, 0, R.drum - 0.12, 0, TAU, true) as THREE.Path);
      return s;
    })(),
    { thickness: 0.42, bevel: 0.06, curveSegments: 100 },
  );
  move(teeth, 0, 0, Z.barrelTeeth - Z.barrel);
  const drum = turn(
    [
      [0.55, 0.86],
      [0.55, 0.62],
      [R.drum - 0.2, 0.62],
      [R.drum - 0.2, -0.78],
      [R.drum, -0.78],
      [R.drum, 0.8],
      [R.drum - 0.06, 0.86],
      [0.55, 0.86],
    ],
    120,
  );
  return { name: "Barrel", at: [...POS.barrel, Z.barrel], meshes: { Brass: merge([teeth, drum]) } };
}

const gearRing = (z: number, m: number) => gearOutline(z, m);

function barrelArbor(): Part {
  return {
    name: "BarrelArbor",
    at: [...POS.barrel, Z.barrel],
    meshes: {
      Steel: merge([arbor(0.48, -1.95, 1.9), cylinder(1.18, -0.7, 0.55, 40, 0.08), plate(polygon([[0.3, 0.3], [-0.3, 0.3], [-0.3, -0.3], [0.3, -0.3]]), { thickness: 0.5, bevel: 0.03 }).translate(0, 0, -2.05)]),
    },
  };
}

function centerWheel(): Part {
  return {
    name: "CenterWheel",
    at: [0, 0, Z.centerWheel],
    meshes: {
      Brass: gear({ teeth: T.centerWheel, module: M.center, thickness: 0.28, bevel: 0.045, spokes: 5, spokeWidth: 0.42, hub: 0.95, rim: 0.42 }),
      Steel: merge([
        pinion(T.centerPinion, M.barrel, 1.55).translate(0, 0, -1.3),
        arbor(0.32, -2.55, 0.9),
        cylinder(0.85, -0.3, 0.24, 32),
      ]),
    },
  };
}

function thirdWheel(): Part {
  return {
    name: "ThirdWheel",
    at: [...POS.third, Z.thirdWheel],
    meshes: {
      Brass: gear({ teeth: T.thirdWheel, module: M.third, thickness: 0.24, bevel: 0.04, spokes: 5, spokeWidth: 0.34, hub: 0.7, rim: 0.34 }),
      Steel: merge([
        pinion(T.thirdPinion, M.center, 0.9).translate(0, 0, 0.72),
        arbor(0.17, -1.75, 1.75),
        cylinder(0.5, -0.24, 0.24, 28),
      ]),
    },
  };
}

function fourthWheel(): Part {
  return {
    name: "FourthWheel",
    at: [...POS.fourth, Z.fourthWheel],
    meshes: {
      Brass: gear({ teeth: T.fourthWheel, module: M.fourth, thickness: 0.22, bevel: 0.035, spokes: 5, spokeWidth: 0.28, hub: 0.6, rim: 0.3 }),
      Steel: merge([
        pinion(T.fourthPinion, M.third, 0.8).translate(0, 0, 0.62),
        // This arbor runs through the plate to carry the small seconds hand.
        arbor(0.14, -1.05, Z.secondHand - Z.fourthWheel + 0.1),
        cylinder(0.42, -0.2, 0.2, 28),
      ]),
    },
  };
}

function escapeWheel(): Part {
  return {
    name: "EscapeWheel",
    at: [...POS.escape, Z.escapeWheel],
    meshes: {
      Steel: merge([
        plate(escapeWheelShape(T.escapeWheel, ESCAPE_RADIUS), { thickness: 0.2, bevel: 0.03 }),
        pinion(T.escapePinion, M.fourth, 0.9).translate(0, 0, -0.75),
        arbor(0.12, -1.85, 1.6),
        cylinder(0.34, -0.2, 0.2, 24),
      ]),
    },
  };
}

function palletFork(): Part {
  const P = POS.pallet;
  const E = sub(POS.escape, P);
  const L = sub(POS.balance, P);
  const u: Vec2 = [L[0] / Math.hypot(...L), L[1] / Math.hypot(...L)];
  const n: Vec2 = [-u[1], u[0]];
  const along = (d: number, s = 0): Vec2 => [u[0] * d + n[0] * s, u[1] * d + n[1] * s];
  const reach = Math.hypot(...L) - IMPULSE_RADIUS;
  // Stones: ±30° about the line of centres, on the escape wheel's rim.
  const base = Math.atan2(P[1] - POS.escape[1], P[0] - POS.escape[0]);
  const stoneAt = (s: 1 | -1) => {
    const a = base + (s * Math.PI) / 6;
    return { p: [E[0] + Math.cos(a) * ESCAPE_RADIUS, E[1] + Math.sin(a) * ESCAPE_RADIUS] as Vec2, a };
  };
  const stones = [stoneAt(1), stoneAt(-1)];
  const field = sdf.cut(
    0.08,
    sdf.union(
      0.35,
      sdf.circle(0, 0, 0.5),
      ...stones.map((s) => sdf.arm([0, 0], [s.p[0] + Math.cos(s.a) * 0.42, s.p[1] + Math.sin(s.a) * 0.42], 0.3, 0.27)),
      sdf.arm([0, 0], along(reach - 0.45), 0.27, 0.17),
      sdf.arm(along(reach - 0.45), along(reach + 0.22, 0.36), 0.16, 0.11),
      sdf.arm(along(reach - 0.45), along(reach + 0.22, -0.36), 0.16, 0.11),
    ),
    sdf.arm(along(reach - 0.12), along(reach + 0.9), 0.15),
  );
  const body = plate(traceSDF(field, 4.4, 0.025, 0.004), { thickness: 0.2, bevel: 0.04 });
  const stoneGeo = stones.map(({ p, a }) => {
    const g = plate(polygon([[-0.03, -0.13], [0.72, -0.13], [0.72, 0.13], [0.05, 0.13]]), { thickness: 0.34, bevel: 0.02 });
    g.rotateZ(a);
    return move(g, p[0], p[1], 0);
  });
  return {
    name: "PalletFork",
    at: [...P, Z.escapeWheel],
    meshes: { Steel: merge([body, arbor(0.12, -0.9, 1.5)]), Ruby: merge(stoneGeo) },
  };
}

function balance(): Part {
  const L = POS.balance;
  const toFork = Math.atan2(POS.pallet[1] - L[1], POS.pallet[0] - L[0]);
  const arms = traceSDF(
    sdf.cut(
      0,
      sdf.union(
        0.5,
        sdf.circle(0, 0, 0.72),
        ...[0, 120, 240].map((a) => sdf.arm([0, 0], dir(a + 30, 3.9), 0.3, 0.26)),
      ),
      sdf.circle(0, 0, 0.16),
    ),
    4.5,
    0.04,
  );
  const weights = [90, 210, 330, 30, 150, 270].map((a, i) => {
    const p = dir(a, 3.62);
    const r = i < 3 ? 0.34 : 0.26;
    return cylinder(r, -0.26, 0.26, 20, 0.05).translate(p[0], p[1], 0);
  });
  // Roller table with the impulse pin, level with the fork.
  const roller = move(cylinder(0.95, -0.09, 0.09, 40, 0.03), 0, 0, 1.36);
  const pin = cylinder(0.12, 1.4, 1.95, 16, 0.02).translate(Math.cos(toFork) * IMPULSE_RADIUS, Math.sin(toFork) * IMPULSE_RADIUS, 0);
  return {
    name: "Balance",
    at: [...L, Z.balance],
    meshes: {
      Gold: merge([tube(3.85, R.balance, -0.3, 0.3, 120, 0.07), plate(arms, { thickness: 0.24, bevel: 0.05 })]),
      Steel: merge([arbor(0.15, -1.15, 2.95), roller, cylinder(0.5, -0.75, -0.12, 28), ...weights]),
      Ruby: pin,
    },
  };
}

/* ---- winding --------------------------------------------------------- */

function ratchetWheel(): Part {
  return {
    name: "RatchetWheel",
    at: [...POS.barrel, Z.ratchet],
    meshes: {
      Steel: gear({ teeth: T.ratchetWheel, module: M.winding, thickness: 0.34, bevel: 0.06, segments: 2, spokes: 6, spokeWidth: 0.34, hub: 0.95, rim: 0.42, sweep: 0.55 }),
      BluedSteel: screw(0, 0, -0.24, 0.72, 0.6),
    },
  };
}

function crownWheel(): Part {
  return {
    name: "CrownWheel",
    at: [...POS.crownWheel, Z.ratchet],
    meshes: {
      Steel: gear({ teeth: T.crownWheel, module: M.winding, thickness: 0.34, bevel: 0.06, segments: 2 }),
      BluedSteel: merge([screw(0, 0, -0.24, 0.8, 0.2)]),
      Gold: tube(0.95, 1.25, -0.24, -0.1, 40, 0.04),
    },
  };
}

function crown(): Part {
  // Built along +z, then laid onto the stem's axis (+x).
  const flutes = 32;
  const pts: Vec2[] = [];
  for (let i = 0; i < flutes * 6; i++) {
    const a = (i / (flutes * 6)) * TAU;
    const r = 3.15 - 0.2 * Math.pow(Math.abs(Math.sin((a * flutes) / 2)), 0.7);
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const knob = plate(polygon(pts), { thickness: 3.1, bevel: 0.35, segments: 4, creaseDeg: 40 }).translate(0, 0, 2.3);
  const cap = turn(
    [
      [0, 3.8],
      [2.6, 3.8],
      [2.5, 4.0],
      [1.9, 4.14],
      [1, 4.22],
      [0, 4.25],
    ],
    64,
    40,
  );
  const collar = cylinder(2.2, -0.2, 0.85, 48, 0.1);
  const stem = merge([cylinder(0.42, -10.6, 0, 24), pinionAlong(), cylinder(0.75, -7.5, -6.6, 24)]);
  const lay = (g: G) => g.rotateY(Math.PI / 2);
  return {
    name: "Crown",
    at: [20.1, 0, Z.stem],
    meshes: { CaseBrushed: lay(knob), CasePolished: lay(merge([cap, collar])), Steel: lay(stem) },
  };
}
const pinionAlong = () => pinion(T.windingPinion, 0.158, 1.0).translate(0, 0, 11.15 - 20.1);

function reverserWheel(): Part {
  return {
    name: "ReverserWheel",
    at: [...POS.reverser, Z.reverserWheel],
    meshes: {
      Gold: gear({ teeth: T.reverserWheel, module: M.rotor, thickness: 0.22, bevel: 0.04, spokes: 3, spokeWidth: 0.7, hub: 0.7, rim: 0.3 }),
      Steel: cylinder(0.42, -0.24, 0.16, 28),
    },
  };
}
const reverserPinion = (): Part => ({
  name: "ReverserPinion",
  at: [...POS.reverser, Z.reductionWheel],
  meshes: { Steel: merge([pinion(T.reverserPinion, M.reduction, 0.24), arbor(0.16, -0.7, 0.9)]) },
});
const reductionWheel = (): Part => ({
  name: "ReductionWheel",
  at: [...POS.reduction, Z.reductionWheel],
  meshes: {
    Gold: gear({ teeth: T.reductionWheel, module: M.reduction, thickness: 0.2, bevel: 0.035, spokes: 5, spokeWidth: 0.3, hub: 0.62, rim: 0.3 }),
    Steel: merge([pinion(T.reductionPinion, M.winding, 0.4).translate(0, 0, 0.4), arbor(0.16, -0.25, 0.9)]),
  },
});

function rotor(): Part {
  const sector = sdf.and(sdf.half(0, 1, 0.9), sdf.cut(0, sdf.circle(0, 0, R.rotor), sdf.circle(0, 0, 9.7)));
  const web = sdf.and(
    sdf.circle(0, 0, 9.9),
    sdf.union(
      1.4,
      sdf.circle(0, 0, 2.5),
      sdf.arm([0, 0], [-10.4, -0.2], 0.95, 0.95),
      sdf.arm([0, 0], [10.4, -0.2], 0.95, 0.95),
      sdf.arm([0, 0], [-5.4, -8.6], 0.8, 0.8),
      sdf.arm([0, 0], [5.4, -8.6], 0.8, 0.8),
    ),
  );
  const weight = plate(traceSDF(sector, 13.4), { thickness: 1.0, bevel: 0.16, segments: 3, creaseDeg: 40 });
  const arms = plate(traceSDF(sdf.cut(0, web, sdf.circle(0, 0, 1.5)), 13.4), { thickness: 0.34, bevel: 0.09, segments: 2 });
  const balls = Array.from({ length: 7 }, (_, i) => {
    const p = dir((i * 360) / 7, 1.18);
    return outward(new THREE.SphereGeometry(0.21, 14, 10)).translate(p[0], p[1], -0.12);
  }).map((g) => planarUV(g));
  return {
    name: "Rotor",
    at: [0, 0, Z.rotor],
    meshes: {
      BridgeSteel: arms,
      Steel: merge([tube(1.38, 1.62, -0.3, 0.3, 48, 0.05), cylinder(0.98, -0.26, 0.24, 40), ...balls]),
      Gold: merge([weight, gear({ teeth: T.rotorGear, module: M.rotor, thickness: 0.24, bevel: 0.03 }).translate(0, 0, Z.reverserWheel - Z.rotor), cylinder(0.55, 0.2, 0.8, 24)]),
      BluedSteel: screw(0, 0, -0.34, 0.62, 0.4),
    },
  };
}

/* ---- motion work, dial and hands ------------------------------------- */

const cannonPinion = (): Part => ({
  name: "CannonPinion",
  at: [0, 0, Z.motionWork],
  meshes: { Steel: merge([pinion(T.cannonPinion, M.motionA, 0.5), tube(0.2, 0.34, 0.1, Z.minuteHand - Z.motionWork, 24, 0.03)]) },
});
const minuteWheel = (): Part => ({
  name: "MinuteWheel",
  at: [...POS.minuteWheel, Z.motionWork],
  meshes: {
    Brass: gear({ teeth: T.minuteWheel, module: M.motionA, thickness: 0.2, bevel: 0.03, spokes: 4, spokeWidth: 0.4, hub: 0.65, rim: 0.3 }),
    Steel: pinion(T.minutePinion, M.motionB, 0.45).translate(0, 0, 0.38),
  },
});
const hourWheel = (): Part => ({
  name: "HourWheel",
  at: [0, 0, Z.motionWork + 0.42],
  meshes: {
    Brass: (() => {
      const g = gear({ teeth: T.hourWheel, module: M.motionB, thickness: 0.2, bevel: 0.03, spokes: 4, spokeWidth: 0.5, hub: 0.75, rim: 0.3 });
      return merge([g, tube(0.4, 0.56, 0.05, Z.hourHand - Z.motionWork - 0.42, 28, 0.03)]);
    })(),
  },
});

export const SUBDIAL_R = 3.55;

function dial(): Part {
  const [sx, sy] = POS.fourth;
  const face = plate(disc(R.dial, [[0, 0, 0.62], [sx, sy, SUBDIAL_R]]), { thickness: 0.36, bevel: 0.05, segments: 2, curveSegments: 160 });
  const sub = turn(
    [
      [0.22, -0.32],
      [SUBDIAL_R + 0.3, -0.32],
      [SUBDIAL_R + 0.3, -0.18],
      [0.22, -0.18],
      [0.22, -0.32],
    ],
    96,
  );
  // Planar UVs must stay in dial space so the printed track lines up.
  move(sub, sx, sy, 0);
  planarUV(sub);
  const rim = move(tube(SUBDIAL_R - 0.05, SUBDIAL_R + 0.16, 0.02, 0.27, 96, 0.05), sx, sy, 0);
  const bars: G[] = [];
  const facet = (w: number, len: number, h: number) => {
    // Roof-shaped baton, two polished facets.
    const v = [
      [-w, 0, 0], [w, 0, 0], [w, len, 0], [-w, len, 0],
      [-w, 0, h * 0.45], [w, 0, h * 0.45], [w, len, h * 0.45], [-w, len, h * 0.45],
      [0, w * 0.9, h], [0, len - w * 0.9, h],
    ];
    const f = [
      [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7],
      [4, 5, 8], [5, 6, 9], [5, 9, 8], [6, 7, 9], [7, 4, 8], [7, 8, 9], [0, 2, 1], [0, 3, 2],
    ];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(f.flat().flatMap((i) => v[i]), 3));
    return planarUV(crease(outward(g), 5));
  };
  for (let h = 0; h < 12; h++) {
    if (h === 6) {
      bars.push(facet(0.3, 1.5, 0.55).translate(0, 12.55, 0.17).rotateZ(Math.PI));
      continue;
    }
    const a = (-h * TAU) / 12;
    const quarter = h % 3 === 0;
    const len = quarter ? 4.1 : 3.3;
    for (const x of h === 0 ? [-0.52, 0.52] : [0])
      bars.push(facet(quarter ? 0.36 : 0.29, len, 0.55).translate(x, 14.05 - len, 0.17).rotateZ(a));
  }
  return {
    name: "Dial",
    at: [0, 0, Z.dial],
    meshes: { DialFace: face, SubDial: sub, HandGold: merge([...bars, rim]) },
  };
}

/** Faceted dauphine hand pointing at 12. */
function dauphine(length: number, width: number, tail: number, hub: number, height: number) {
  const v = [
    [0, length, 0], [width, length * 0.16, 0], [0, -tail, 0], [-width, length * 0.16, 0],
    [0, length * 0.985, height * 0.5], [0, length * 0.16, height], [0, -tail * 0.96, height * 0.5],
  ];
  const f = [
    [0, 4, 1], [1, 4, 5], [1, 5, 6], [1, 6, 2], [2, 6, 3], [3, 6, 5], [3, 5, 4], [3, 4, 0], [0, 1, 3], [1, 2, 3],
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(f.flat().flatMap((i) => v[i]), 3));
  const blade = planarUV(crease(outward(g), 5));
  return merge([blade, cylinder(hub, 0, height + 0.06, 40, 0.06)]);
}

const hourHand = (): Part => ({ name: "HourHand", at: [0, 0, Z.hourHand], meshes: { HandGold: dauphine(8.6, 0.95, 2.1, 0.85, 0.26) } });
const minuteHand = (): Part => ({ name: "MinuteHand", at: [0, 0, Z.minuteHand], meshes: { HandGold: dauphine(12.9, 0.8, 2.6, 0.7, 0.24) } });
const secondHand = (): Part => ({
  name: "SecondHand",
  at: [...POS.fourth, Z.secondHand - 0.2],
  meshes: {
    HandGold: merge([
      plate(polygon([[-0.1, -1.1], [0.1, -1.1], [0.035, 3.0], [-0.035, 3.0]]), { thickness: 0.09, bevel: 0.015 }),
      cylinder(0.3, -0.08, 0.12, 28),
    ]),
  },
});

/* ---- case ------------------------------------------------------------- */

function lug(sx: 1 | -1, sy: 1 | -1) {
  // Side profile in (y, z): leaves the case high and curves down to the wrist.
  const s = new THREE.Shape();
  s.moveTo(12.5, 1.9);
  s.lineTo(16.2, 1.9);
  s.bezierCurveTo(19.6, 1.9, 22.6, 0.2, 24.3, -4.4);
  s.quadraticCurveTo(24.7, -5.9, 23.4, -6.1);
  s.bezierCurveTo(21.4, -6.2, 19.2, -4.9, 17, -4.9);
  s.lineTo(12.5, -4.9);
  s.closePath();
  const w = 2.7;
  const g = new THREE.ExtrudeGeometry(s, { depth: w - 0.7, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelOffset: -0.35, bevelSegments: 4, curveSegments: 24 });
  g.translate(0, 0, -(w - 0.7) / 2);
  // shape (x, y) → (y, z); extrusion → x
  g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
  g.translate(11.75 * sx, 0, 0);
  if (sy < 0) g.scale(1, -1, 1);
  return planarUV(crease(outward(g), 34));
}

function watchCase(): Part {
  const band = turn(
    [
      [R.caseInner, -5.6],
      [18.9, -5.6],
      [19.5, -5.0],
      [19.95, -3.8],
      [20.05, -1.8],
      [19.95, 0.4],
      [19.6, 1.9],
      [R.caseInner, 1.9],
      [R.caseInner, -5.6],
    ],
    180,
    26,
    false,
  );
  const bezel = turn(
    [
      [15.65, 2.6],
      [R.caseInner, 1.85],
      [19.45, 1.85],
      [19.62, 2.15],
      [19.5, 2.75],
      [18.9, 3.7],
      [18.0, 4.55],
      [17.1, 5.05],
      [16.55, 5.12],
      [16.4, 5.0],
      [16.4, 4.35],
      [15.65, 3.3],
      [15.65, 2.6],
    ],
    180,
    24,
    false,
  );
  // Movement holder: a dark ring between movement and case.
  const holder = tube(R.movement + 0.06, R.caseInner + 0.05, -1.2, 1.6, 120, 0.08);
  const lugs = [lug(1, 1), lug(-1, 1), lug(1, -1), lug(-1, -1)];
  const guards = move(cylinder(2.3, 0, 0.55, 40, 0.1).rotateY(Math.PI / 2), 19.65, 0, Z.stem);
  const bars = [1, -1].map((s) => cylinder(0.7, -10.6, 10.6, 20).rotateY(Math.PI / 2).translate(0, 22.4 * s, -3.6));
  return {
    name: "Case",
    at: [0, 0, 0],
    meshes: { CaseBrushed: merge([band]), CasePolished: merge([bezel, guards, ...lugs]), PlateSteel: merge([holder, ...bars]) },
  };
}

function crystal(): Part {
  const g = turn(
    [
      [0, -0.3],
      [15, -0.3],
      [16.35, -0.75],
      [16.35, 0.15],
      [16.1, 0.42],
      [15, 0.72],
      [12, 1.02],
      [8, 1.24],
      [4, 1.35],
      [0, 1.38],
    ],
    128,
    40,
  );
  return { name: "Crystal", at: [0, 0, Z.crystal], meshes: { Sapphire: g } };
}

function caseBack(): Part {
  const ring = turn(
    [
      [13.6, 0.5],
      [13.6, -0.35],
      [14.0, -0.6],
      [17.0, -0.6],
      [18.5, 0.1],
      [18.8, 0.75],
      [18.8, 1.1],
      [16, 1.1],
      [16, 0.5],
      [13.6, 0.5],
    ],
    180,
    24,
  );
  const screws = Array.from({ length: 6 }, (_, i) => {
    const p = dir(i * 60 + 30, 15.6);
    return screw(p[0], p[1], -0.62, 0.62, i * 1.1);
  });
  const glass = turn(
    [
      [0, -0.5],
      [13.2, -0.45],
      [13.7, -0.3],
      [13.7, 0.25],
      [0, 0.25],
    ],
    120,
    30,
  );
  return { name: "CaseBack", at: [0, 0, Z.caseBack], meshes: { CasePolished: ring, Steel: merge(screws), Sapphire: glass } };
}

/* ---- strap -------------------------------------------------------------- */

function strap(sign: 1 | -1): Part {
  const curve = new THREE.CatmullRomCurve3(
    [
      [0, 20.9, -3.1],
      [0, 23.4, -3.7],
      [0, 27.2, -7.2],
      [0, 30.2, -14],
      [0, 30.8, -23],
      [0, 28, -33],
      [0, 21.5, -41.5],
      [0, 12, -47.5],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  );
  const N = 90;
  const section = 20; // points around the cross-section
  const pts: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];
  const frame = (t: number) => {
    const c = curve.getPointAt(t);
    const d = curve.getTangentAt(t);
    return { c, nrm: new THREE.Vector3(0, -d.z, d.y).normalize() }; // points away from the wrist
  };
  const halfW = (t: number) => (t < 0.03 ? 10.0 : 10.0 - 1.9 * Math.min(1, (t - 0.03) / 0.75));
  const halfT = (t: number) => 1.55 - 0.65 * Math.min(1, t / 0.45);
  const len = curve.getLength();
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const { c, nrm } = frame(t);
    const w = halfW(t);
    const h = halfT(t);
    for (let k = 0; k <= section; k++) {
      const a = (k / section) * TAU;
      // Squircle section with a padded top.
      const e = 0.32;
      const cx = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), e);
      const cy = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.7);
      const pad = cy > 0 ? 1 + 0.25 * (1 - Math.pow(Math.abs(cx), 3)) : 0.7;
      pts.push(cx * w, c.y + nrm.y * cy * h * pad, c.z + nrm.z * cy * h * pad);
      uvs.push((cx * w) / 40 + (cy < 0 ? 0.5 : 0), (t * len) / 40);
    }
  }
  const s = section + 1;
  for (let i = 0; i < N; i++)
    for (let k = 0; k < section; k++) {
      const a = i * s + k;
      idx.push(a, a + 1, a + s, a + 1, a + s + 1, a + s);
    }
  const cap = (row: number) => {
    const c0 = pts.length / 3;
    const base = row * s;
    let y = 0;
    let z = 0;
    for (let k = 0; k < section; k++) {
      y += pts[(base + k) * 3 + 1] / section;
      z += pts[(base + k) * 3 + 2] / section;
    }
    pts.push(0, y, z);
    uvs.push(0, 0);
    for (let k = 0; k < section; k++) row === 0 ? idx.push(c0, base + k + 1, base + k) : idx.push(c0, base + k, base + k + 1);
  };
  cap(0);
  cap(N);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  const leather = crease(outward(g), 50);

  const stitches: G[] = [];
  const count = 44;
  for (let i = 1; i < count; i++) {
    const t = 0.05 + (i / count) * 0.93;
    const { c, nrm } = frame(t);
    const d = curve.getTangentAt(t);
    for (const side of [1, -1]) {
      const st = new THREE.CapsuleGeometry(0.13, 0.72, 2, 6);
      st.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
      const w = halfW(t) - 1.35;
      const cx = w / halfW(t);
      const pad = 1 + 0.25 * (1 - Math.pow(cx, 3));
      const ang = Math.acos(Math.pow(cx, 1 / 0.32));
      const h = halfT(t) * pad * Math.pow(Math.sin(ang), 0.7) + 0.02;
      st.translate(side * w, c.y + nrm.y * h, c.z + nrm.z * h);
      stitches.push(planarUV(st));
    }
  }
  const thread = merge(stitches);
  const all = { Leather: leather, Thread: thread };
  if (sign < 0)
    for (const m of Object.values(all)) {
      m.rotateZ(0);
      const q = new THREE.Matrix4().makeScale(1, -1, 1);
      m.applyMatrix4(q);
      const n = m.attributes;
      // mirrored: restore the winding
      for (const a of Object.values(n)) {
        const arr = a.array as Float32Array;
        const k = a.itemSize;
        for (let t = 0; t < a.count; t += 3)
          for (let j = 0; j < k; j++) {
            const x = (t + 1) * k + j;
            const y = (t + 2) * k + j;
            [arr[x], arr[y]] = [arr[y], arr[x]];
          }
      }
    }
  return { name: sign > 0 ? "StrapUpper" : "StrapLower", at: [0, 0, 0], meshes: all };
}

export const buildParts = (): Part[] => [
  watchCase(),
  crystal(),
  dial(),
  hourHand(),
  minuteHand(),
  secondHand(),
  cannonPinion(),
  minuteWheel(),
  hourWheel(),
  mainPlate(),
  barrel(),
  barrelArbor(),
  centerWheel(),
  thirdWheel(),
  fourthWheel(),
  escapeWheel(),
  palletFork(),
  trainBridge(),
  balance(),
  balanceCock(),
  barrelBridge(),
  ratchetWheel(),
  crownWheel(),
  reverserPinion(),
  reverserWheel(),
  reductionWheel(),
  rotor(),
  crown(),
  caseBack(),
  strap(1),
  strap(-1),
];
