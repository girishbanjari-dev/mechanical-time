import type { PartName } from "@/components/watch/parts";
import { chapterStart as S } from "@/lib/chapters";

export interface PartLabel {
  part: PartName;
  /** Point on the part, in millimetres from its pivot. */
  at: [number, number, number];
  title: string;
  note: string;
  from: number;
  to: number;
  /** Direction of the leader line, in pixels. */
  lead: [number, number];
}

/** Callouts pinned to real parts. Shown between two moments of the film. */
export const LABELS: PartLabel[] = [
  { part: "Barrel", at: [-4.6, 2.4, -0.8], title: "Barrel", note: "Holds the mainspring", from: S.movement + 0.35, to: S.movement + 1.3, lead: [-70, -64] },
  { part: "BarrelArbor", at: [0, 0, -1.9], title: "Arbor", note: "Winds the spring from the middle", from: S.movement + 0.5, to: S.movement + 1.3, lead: [84, 70] },
  { part: "CenterWheel", at: [0, 0, -2.2], title: "Centre wheel", note: "1 turn an hour", from: S.movement + 1.75, to: S.movement + 2.35, lead: [70, -80] },
  { part: "ThirdWheel", at: [0, 0, -1.4], title: "Third wheel", note: "8 turns an hour", from: S.movement + 1.95, to: S.movement + 2.95, lead: [-84, 76] },
  { part: "FourthWheel", at: [0, 0, -0.8], title: "Fourth wheel", note: "1 turn a minute, and it carries the seconds hand", from: S.movement + 2.3, to: S.movement + 3.0, lead: [86, 70] },
  { part: "EscapeWheel", at: [0, 0, -1.4], title: "Escape wheel", note: "12 turns a minute", from: S.movement + 3.6, to: S.movement + 4.5, lead: [76, 84] },
  { part: "PalletFork", at: [0, 0, -0.7], title: "Pallet fork", note: "Stops the wheel, then lets one tooth go", from: S.movement + 4.0, to: S.movement + 4.6, lead: [-84, -70] },
  { part: "Balance", at: [0, 4.1, -0.3], title: "Balance wheel", note: "Swings 270° each way", from: S.heartbeat + 0.8, to: S.heartbeat + 1.35, lead: [-70, -56] },
  { part: "PalletFork", at: [0.8, -0.8, -0.1], title: "Pallet fork", note: "Lets one tooth through on each swing", from: S.heartbeat + 1.95, to: S.heartbeat + 3.0, lead: [-64, -130] },
  { part: "EscapeWheel", at: [1.4, -1.4, -0.1], title: "Escape wheel", note: "Pushes the fork as each tooth slips past", from: S.heartbeat + 2.05, to: S.heartbeat + 3.0, lead: [56, 120] },
  { part: "CrownWheel", at: [0, 0, -0.3], title: "Crown wheel", note: "Turns when you turn the crown", from: S.winding + 1.25, to: S.winding + 2.5, lead: [-76, 84] },
  { part: "RatchetWheel", at: [0, 0, -0.4], title: "Ratchet wheel", note: "Tightens the spring below it", from: S.winding + 1.35, to: S.winding + 2.5, lead: [-80, -84] },
  { part: "Rotor", at: [0, -11.4, -0.5], title: "Rotor", note: "Swings as your arm moves", from: S.winding + 3.6, to: S.winding + 4.7, lead: [80, 60] },
];
