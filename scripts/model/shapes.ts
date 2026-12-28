import { contours } from "d3-contour";
import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Vec2 } from "../../lib/mechanics/layout";

const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ */
/* Finishing: crease normals and planar UVs (1 uv unit = 40 mm)        */
/* ------------------------------------------------------------------ */

export const UV_SPAN = 40;

export function planarUV(g: THREE.BufferGeometry, ox = 0, oy = 0) {
  const p = g.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = (p.getX(i) + ox) / UV_SPAN + 0.5;
    uv[i * 2 + 1] = (p.getY(i) + oy) / UV_SPAN + 0.5;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

export const crease = (g: THREE.BufferGeometry, deg = 32) =>
  toCreasedNormals(g.index ? g.toNonIndexed() : g, (deg * Math.PI) / 180);

export const merge = (list: THREE.BufferGeometry[]) => {
  const flat = list.map((g) => {
    const n = g.index ? g.toNonIndexed() : g;
    for (const key of Object.keys(n.attributes))
      if (!["position", "normal", "uv"].includes(key)) n.deleteAttribute(key);
    n.clearGroups();
    return n;
  });
  const out = mergeGeometries(flat, false);
  if (!out) throw new Error("merge failed");
  return out;
};

export const move = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0) => g.translate(x, y, z);

/* ------------------------------------------------------------------ */
/* Extrusion with a polished bevel (anglage)                           */
/* ------------------------------------------------------------------ */

export interface PlateOptions {
  thickness: number;
  bevel?: number;
  segments?: number;
  curveSegments?: number;
  creaseDeg?: number;
}

/** Extrude a shape centred on z = 0. The outline is kept exact: bevels cut inwards. */
export function plate(shape: THREE.Shape | THREE.Shape[], o: PlateOptions) {
  const b = o.bevel ?? 0;
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: o.thickness - 2 * b,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelOffset: -b,
    bevelSegments: o.segments ?? 1,
    curveSegments: o.curveSegments ?? 48,
  });
  g.translate(0, 0, -(o.thickness - 2 * b) / 2);
  return planarUV(crease(g, o.creaseDeg ?? 30));
}

export const circlePath = (x: number, y: number, r: number) => {
  const p = new THREE.Path();
  p.absarc(x, y, r, 0, TAU, true);
  return p;
};

export const disc = (r: number, holes: [number, number, number][] = []) => {
  const s = new THREE.Shape();
  s.absarc(0, 0, r, 0, TAU, false);
  for (const h of holes) s.holes.push(circlePath(...h));
  return s;
};

export const polygon = (pts: Vec2[]) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));

/* ------------------------------------------------------------------ */
/* Gears                                                               */
/* ------------------------------------------------------------------ */

export interface GearOptions {
  teeth: number;
  module: number;
  /** Rim width inside the tooth roots. */
  rim?: number;
  hub?: number;
  spokes?: number;
  spokeWidth?: number;
  /** Curve of the spokes, radians from hub to rim. */
  sweep?: number;
}

/** Ogival watch teeth: straight radial flanks with a rounded epicycloidal tip. */
export function gearOutline(teeth: number, module: number): Vec2[] {
  const rp = (teeth * module) / 2;
  const tip = rp + module * 0.95;
  const root = rp - module * 1.2;
  const pitch = TAU / teeth;
  const pts: Vec2[] = [];
  const add = (a: number, r: number) => pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  for (let i = 0; i < teeth; i++) {
    const c = i * pitch;
    add(c - pitch * 0.235, root);
    add(c - pitch * 0.225, rp);
    add(c - pitch * 0.15, rp + module * 0.55);
    add(c, tip);
    add(c + pitch * 0.15, rp + module * 0.55);
    add(c + pitch * 0.225, rp);
    add(c + pitch * 0.235, root);
    add(c + pitch * 0.5, root - module * 0.12);
  }
  return pts;
}

export function gearShape(o: GearOptions) {
  const shape = polygon(gearOutline(o.teeth, o.module));
  const rp = (o.teeth * o.module) / 2;
  const outer = rp - o.module * 1.3 - (o.rim ?? 0.35);
  const hub = o.hub ?? 0.6;
  const n = o.spokes ?? 0;
  if (n > 0) {
    const w = (o.spokeWidth ?? 0.35) / 2;
    const sweep = o.sweep ?? 0;
    for (let i = 0; i < n; i++) {
      const a0 = (i * TAU) / n;
      const a1 = ((i + 1) * TAU) / n;
      const pts: Vec2[] = [];
      const inner = Math.max(hub, w / Math.sin(Math.PI / n) + 0.02);
      const at = (r: number) => (sweep * (r - inner)) / (outer - inner);
      const edge = (r: number, side: 1 | -1, base: number) => {
        const a = base + at(r) + (side * w) / r;
        return [Math.cos(a) * r, Math.sin(a) * r] as Vec2;
      };
      const steps = 10;
      for (let k = 0; k <= steps; k++) pts.push(edge(inner + ((outer - inner) * k) / steps, 1, a0));
      const sA = a0 + sweep + w / outer;
      const eA = a1 + sweep - w / outer;
      const arc = Math.max(6, Math.round((eA - sA) * 14));
      for (let k = 1; k < arc; k++) {
        const a = sA + ((eA - sA) * k) / arc;
        pts.push([Math.cos(a) * outer, Math.sin(a) * outer]);
      }
      for (let k = steps; k >= 0; k--) pts.push(edge(inner + ((outer - inner) * k) / steps, -1, a1));
      const h = new THREE.Path(pts.map(([x, y]) => new THREE.Vector2(x, y)));
      shape.holes.push(h);
    }
  }
  return shape;
}

export const gear = (o: GearOptions & PlateOptions) => plate(gearShape(o), o);

/** Solid pinion cut from the same tooth profile. */
export const pinion = (teeth: number, module: number, length: number) =>
  plate(polygon(gearOutline(teeth, module)), { thickness: length, bevel: Math.min(0.05, length / 6) });

/** Escape wheel with club teeth. Turns counter-clockwise seen from the dial. */
export function escapeWheelShape(teeth: number, r: number) {
  const pitch = TAU / teeth;
  const pts: Vec2[] = [];
  const add = (a: number, rr: number) => pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  const root = r * 0.76;
  for (let i = 0; i < teeth; i++) {
    const c = i * pitch;
    // Locking corner sits at angle c; the tooth leans forward into its rotation.
    add(c - pitch * 0.72, root);
    add(c - pitch * 0.5, root * 1.015);
    add(c - pitch * 0.34, r * 0.86);
    add(c - pitch * 0.2, r * 1.03); // heel of the club
    add(c, r); // locking corner
    add(c - pitch * 0.03, r * 0.95);
    add(c - pitch * 0.16, r * 0.84);
    add(c + pitch * 0.02, root * 1.02);
  }
  const shape = polygon(pts);
  const outer = root - 0.28;
  for (let i = 0; i < 4; i++) {
    const a0 = (i * TAU) / 4 + 0.14;
    const a1 = ((i + 1) * TAU) / 4 - 0.14;
    const h = new THREE.Path();
    const hub = 0.55;
    const n = 14;
    const v: THREE.Vector2[] = [];
    for (let k = 0; k <= n; k++) {
      const a = a0 + ((a1 - a0) * k) / n;
      v.push(new THREE.Vector2(Math.cos(a) * outer, Math.sin(a) * outer));
    }
    for (let k = 4; k >= 0; k--) {
      const a = a0 + 0.18 + ((a1 - a0 - 0.36) * k) / 4;
      v.push(new THREE.Vector2(Math.cos(a) * hub, Math.sin(a) * hub));
    }
    h.setFromPoints(v);
    shape.holes.push(h);
  }
  return shape;
}

/* ------------------------------------------------------------------ */
/* Lathed parts                                                        */
/* ------------------------------------------------------------------ */

/** Flip the winding if a closed surface is inside out. */
export function outward(src: THREE.BufferGeometry) {
  const g = src.index ? src.toNonIndexed() : src;
  const p = g.attributes.position.array as Float32Array;
  let v = 0;
  for (let i = 0; i < p.length; i += 9)
    v +=
      p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) -
      p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) +
      p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
  if (v < 0) {
    for (const a of Object.values(g.attributes)) {
      const n = a.itemSize;
      const d = a.array as Float32Array;
      for (let t = 0; t < a.count; t += 3)
        for (let k = 0; k < n; k++) {
          const i = (t + 1) * n + k;
          const j = (t + 2) * n + k;
          [d[i], d[j]] = [d[j], d[i]];
        }
    }
  }
  return g;
}

/** Turn a closed (r, z) profile about the z axis. */
export function turn(profile: Vec2[], segments = 64, creaseDeg = 28, planar = true) {
  const g = new THREE.LatheGeometry(
    profile.map(([r, z]) => new THREE.Vector2(Math.max(r, 0), z)),
    segments,
  );
  g.rotateX(Math.PI / 2); // lathe axis y → z
  const c = crease(outward(g), creaseDeg);
  return planar ? planarUV(c) : c;
}

export const cylinder = (r: number, z0: number, z1: number, segments = 32, chamfer = 0.04) =>
  turn(
    [
      [0, z0],
      [r - chamfer, z0],
      [r, z0 + chamfer],
      [r, z1 - chamfer],
      [r - chamfer, z1],
      [0, z1],
    ],
    segments,
  );

export const tube = (ri: number, ro: number, z0: number, z1: number, segments = 64, c = 0.06) =>
  turn(
    [
      [ri, z0 + c],
      [ri + c, z0],
      [ro - c, z0],
      [ro, z0 + c],
      [ro, z1 - c],
      [ro - c, z1],
      [ri + c, z1],
      [ri, z1 - c],
      [ri, z0 + c],
    ],
    segments,
  );

/* ------------------------------------------------------------------ */
/* Organic plates and bridges from signed distance fields              */
/* ------------------------------------------------------------------ */

export type SDF = (x: number, y: number) => number;

export const sdf = {
  circle:
    (cx: number, cy: number, r: number): SDF =>
    (x, y) =>
      Math.hypot(x - cx, y - cy) - r,
  /** Tapered capsule from a to b. */
  arm:
    (a: Vec2, b: Vec2, ra: number, rb = ra): SDF =>
    (x, y) => {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) - (ra + (rb - ra) * t);
    },
  half:
    (nx: number, ny: number, d: number): SDF =>
    (x, y) =>
      x * nx + y * ny - d,
  union:
    (k: number, ...f: SDF[]): SDF =>
    (x, y) => {
      let d = f[0](x, y);
      for (let i = 1; i < f.length; i++) {
        const e = f[i](x, y);
        const h = k > 0 ? Math.max(k - Math.abs(d - e), 0) / k : 0;
        d = Math.min(d, e) - (h * h * k) / 4;
      }
      return d;
    },
  cut:
    (k: number, base: SDF, ...f: SDF[]): SDF =>
    (x, y) => {
      let d = base(x, y);
      for (const g of f) {
        const e = -g(x, y);
        const h = k > 0 ? Math.max(k - Math.abs(d - e), 0) / k : 0;
        d = Math.max(d, e) + (h * h * k) / 4;
      }
      return d;
    },
  and:
    (...f: SDF[]): SDF =>
    (x, y) =>
      Math.max(...f.map((g) => g(x, y))),
};

function simplify(pts: Vec2[], eps: number): Vec2[] {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let max = 0;
    let idx = -1;
    const [ax, ay] = pts[a];
    const dx = pts[b][0] - ax;
    const dy = pts[b][1] - ay;
    const len = Math.hypot(dx, dy);
    for (let i = a + 1; i < b; i++) {
      const px = pts[i][0] - ax;
      const py = pts[i][1] - ay;
      const d = len < 1e-9 ? Math.hypot(px, py) : Math.abs(px * dy - py * dx) / len;
      if (d > max) {
        max = d;
        idx = i;
      }
    }
    if (max > eps && idx > 0) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/** Trace the zero line of a distance field into shapes with holes. */
export function traceSDF(f: SDF, extent: number, cell = 0.06, eps = 0.008): THREE.Shape[] {
  const n = Math.ceil((extent * 2) / cell);
  const values = new Float64Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) values[j * n + i] = -f(-extent + (i + 0.5) * cell, -extent + (j + 0.5) * cell);
  const [c] = contours().size([n, n]).thresholds([0])(Array.from(values));
  const conv = (ring: number[][]) => {
    const pts = ring.map(([x, y]) => [-extent + x * cell, -extent + y * cell] as Vec2);
    return simplify(pts, eps).slice(0, -1);
  };
  return c.coordinates
    .map((poly) => {
      const shape = polygon(conv(poly[0]));
      for (const hole of poly.slice(1)) {
        const h = conv(hole);
        if (h.length > 2) shape.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
      }
      return shape;
    })
    .filter((s) => s.getPoints().length > 2);
}
