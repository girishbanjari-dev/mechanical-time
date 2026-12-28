import type { MovementState } from "@/lib/mechanics/kinematics";

type V3 = [number, number, number];

export interface PartConfig {
  /** Offset from home while suspended, in millimetres. */
  apart: V3;
  /** Extra tumble while suspended, in radians. */
  tumble: V3;
  /** Offset used instead when the part would block the camera. */
  clear?: V3;
  /** Which solved angle turns this part, and about which axis. */
  spin?: keyof MovementState;
  axis?: "x" | "z";
}

/**
 * Suspended layout. Parts are strung out along the watch's own axis in the
 * order they are fitted, small ones drifting wider, so it reads as an exploded
 * drawing instead of a cloud.
 */
export const PARTS = {
  Case: { apart: [0, 0, 10], tumble: [0.1, -0.16, 0.5] },
  Crystal: { apart: [2, 3, 46], tumble: [0.12, 0.2, 0] },
  Dial: { apart: [0, 0, 24], tumble: [-0.05, 0.08, -0.35] },
  HourHand: { apart: [-5, 8, 31], tumble: [0.3, 0.3, 0.9], spin: "hourHand" },
  MinuteHand: { apart: [7, -3, 36], tumble: [-0.3, 0.2, -0.6], spin: "minuteHand" },
  SecondHand: { apart: [3, -11, 35], tumble: [0.4, -0.3, 0.4], spin: "secondHand" },
  CannonPinion: { apart: [0, 0, 17], tumble: [0.2, 0.2, 0], spin: "minuteHand" },
  MinuteWheel: { apart: [15, 13, 19], tumble: [0.3, -0.3, 0], spin: "minuteWheel" },
  HourWheel: { apart: [-15, 13, 20], tumble: [-0.2, 0.3, 0], spin: "hourWheel" },
  MainPlate: { apart: [0, 0, 2], tumble: [0.03, 0.05, 0.25] },
  Barrel: { apart: [8, 12, -10], tumble: [0.16, -0.14, 0], clear: [14, 24, -20], spin: "barrel" },
  BarrelArbor: { apart: [11, 18, -19], tumble: [0.25, -0.2, 0], clear: [16, 27, -28], spin: "ratchet" },
  MainSpring: { apart: [9.5, 15, -15], tumble: [0.2, -0.16, 0], clear: [15, 25, -24], spin: "barrel" },
  CenterWheel: { apart: [-9, 9, -13], tumble: [-0.14, 0.2, 0], clear: [-22, 16, -22], spin: "center" },
  ThirdWheel: { apart: [12, -9, -15], tumble: [0.2, 0.16, 0], clear: [18, -20, -22], spin: "third" },
  FourthWheel: { apart: [3, -13, -20], tumble: [-0.2, -0.12, 0], clear: [2, -26, -24], spin: "fourth" },
  EscapeWheel: { apart: [-9, -12, -22], tumble: [0.3, 0.24, 0], clear: [-14, -24, -26], spin: "escape" },
  PalletFork: { apart: [-12, -5, -27], tumble: [0.34, -0.3, 0.2], clear: [-22, -14, -30], spin: "lever" },
  TrainBridge: { apart: [5, -9, -30], tumble: [0.12, 0.2, -0.12], clear: [6, -34, -34] },
  Balance: { apart: [-7, 9, -31], tumble: [0.2, 0.22, 0], clear: [-32, 8, -34], spin: "balance" },
  HairSpring: { apart: [-8.5, 12, -36], tumble: [0.24, 0.26, 0], clear: [-34, 9.5, -40] },
  BalanceCock: { apart: [-9, 16, -42], tumble: [-0.2, 0.24, 0.16], clear: [-34, 20, -40] },
  BarrelBridge: { apart: [6, 6, -36], tumble: [-0.1, 0.12, 0.16], clear: [22, 34, -36] },
  RatchetWheel: { apart: [10, 12, -44], tumble: [0.24, -0.2, 0], clear: [20, 32, -46], spin: "ratchet" },
  CrownWheel: { apart: [15, -3, -42], tumble: [-0.2, 0.3, 0], clear: [36, 8, -44], spin: "crownWheel" },
  ReverserPinion: { apart: [-3, -4, -46], tumble: [0.2, 0.2, 0], clear: [-34, 26, -46], spin: "reverserPinion" },
  ReverserWheel: { apart: [-6, -8, -50], tumble: [0.24, 0.2, 0], clear: [-34, 26, -50], spin: "reverser" },
  ReductionWheel: { apart: [2, -12, -47], tumble: [-0.24, 0.16, 0], clear: [-20, 36, -46], spin: "reduction" },
  Rotor: { apart: [0, 0, -58], tumble: [0.08, 0.14, 0.7], clear: [0, 52, -40], spin: "rotor" },
  Crown: { apart: [15, 0, 2], tumble: [0, 0.3, 0.2], clear: [26, 0, 0], spin: "stem", axis: "x" },
  CaseBack: { apart: [0, 0, -72], tumble: [-0.08, 0.1, 0.4], clear: [0, -58, -30] },
  StrapUpper: { apart: [0, 60, -10], tumble: [0.3, 0, 0] },
  StrapLower: { apart: [0, -60, -10], tumble: [-0.3, 0, 0] },
} satisfies Record<string, PartConfig>;

export type PartName = keyof typeof PARTS;
export const PART_NAMES = Object.keys(PARTS) as PartName[];
export const partConfig = (n: PartName): PartConfig => PARTS[n];
