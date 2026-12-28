/**
 * The page and the 3D timeline share this list. `length` is measured in
 * viewport heights of scrolling, and one unit of timeline time is one viewport,
 * so a section and its scene can never drift apart.
 */
export const CHAPTERS = [
  { id: "hero", name: "Suspended", length: 2.4 },
  { id: "assembly", name: "Assembly", length: 4.2 },
  { id: "movement", name: "Inside the movement", length: 5 },
  { id: "heartbeat", name: "Heartbeat", length: 4.4 },
  { id: "winding", name: "Two ways to wind", length: 5.2 },
  { id: "reveal", name: "The watch", length: 7.4 },
] as const;

export type ChapterId = (typeof CHAPTERS)[number]["id"];

export const chapterStart = (() => {
  let t = 0;
  const out = {} as Record<ChapterId, number>;
  for (const c of CHAPTERS) {
    out[c.id] = t;
    t += c.length;
  }
  return out;
})();

/** Page height in viewports, and how much of it can be scrolled. */
export const TOTAL_VH = CHAPTERS.reduce((a, c) => a + c.length, 0);
export const TIMELINE_LENGTH = TOTAL_VH - 1;

export const chapterAt = (t: number): ChapterId => {
  let id: ChapterId = "hero";
  // A chapter takes over once its section fills half the screen.
  for (const c of CHAPTERS) if (t + 0.5 >= chapterStart[c.id]) id = c.id;
  return id;
};
