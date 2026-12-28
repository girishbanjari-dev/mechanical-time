/**
 * The rotor's swing over the automatic-winding scene, as a pure function of
 * scroll, plus the total distance swung. Winding depends on distance, because
 * the reversing wheel makes both directions wind.
 */
const STEPS = 900;
const SWINGS = 9;

const angleAt = (s: number) => {
  const envelope = Math.sin(Math.PI * Math.min(1, Math.max(0, s))) ** 0.6;
  return envelope * (2.3 * Math.sin(s * SWINGS * Math.PI * 2) + 0.5 * Math.sin(s * 23));
};

const table = (() => {
  const t = new Float64Array(STEPS + 1);
  for (let i = 1; i <= STEPS; i++) t[i] = t[i - 1] + Math.abs(angleAt(i / STEPS) - angleAt((i - 1) / STEPS));
  return t;
})();

export function rotorAt(s: number) {
  const x = Math.min(1, Math.max(0, s)) * STEPS;
  const i = Math.min(STEPS - 1, Math.floor(x));
  return { rotor: angleAt(s), rotorTravel: table[i] + (table[i + 1] - table[i]) * (x - i) };
}
