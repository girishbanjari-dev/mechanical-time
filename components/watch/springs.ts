import * as THREE from "three";
import { R } from "@/lib/mechanics/layout";
import { HAIRSPRING, RELAXED_TURNS, SPRING_PITCH, WOUND_TURNS } from "@/lib/mechanics/spring";

/**
 * Both springs change shape as they work, so they are bent in the vertex shader
 * rather than stored in the GLB. Each vertex carries (offset across the ribbon,
 * position along the spring 0–1, height).
 */
function ribbon(segments: number, thickness: number, height: number) {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const t = thickness / 2;
  const h = height / 2;
  const faces: [number, number, number, number, number, number][] = [
    // from (offset, z) to (offset, z), normal (radial, z)
    [t, -h, t, h, 1, 0],
    [t, h, -t, h, 0, 1],
    [-t, h, -t, -h, -1, 0],
    [-t, -h, t, -h, 0, -1],
  ];
  for (const [o0, z0, o1, z1, nr, nz] of faces) {
    const base = pos.length / 3;
    for (let i = 0; i <= segments; i++) {
      const s = i / segments;
      pos.push(o0, s, z0, o1, s, z1);
      nor.push(nr, 0, nz, nr, 0, nz);
      uv.push(s * 9, 0, s * 9, 0.1);
      if (i < segments) {
        const a = base + i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function bend(base: THREE.Material, key: string, uniform: { value: number }, curve: string) {
  const m = base.clone() as THREE.MeshPhysicalMaterial;
  const finish = base.onBeforeCompile;
  m.side = THREE.DoubleSide;
  m.defines = { ...(base as THREE.MeshPhysicalMaterial).defines };
  m.customProgramCacheKey = () => `spring-${key}`;
  m.onBeforeCompile = (shader, renderer) => {
    finish.call(m, shader, renderer);
    shader.uniforms.uBend = uniform;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nuniform float uBend;\nvec2 springCurve(float s){ ${curve} }`)
      .replace(
        "#include <beginnormal_vertex>",
        `vec2 rf = springCurve(position.y); float sc = cos(rf.y), ss = sin(rf.y);
         vec3 objectNormal = vec3(normal.x * sc, normal.x * ss, normal.z);
         #ifdef USE_TANGENT
           vec3 objectTangent = vec3(tangent.xyz);
         #endif`,
      )
      .replace(
        "#include <begin_vertex>",
        "vec3 transformed = vec3((rf.x + position.x) * sc, (rf.x + position.x) * ss, position.z);",
      );
  };
  return m;
}

const f = (n: number) => n.toFixed(6);

export function createSprings(materials: { Spring: THREE.Material; HairSpring: THREE.Material }) {
  const wound = { value: 1 };
  const twist = { value: 0 };

  const ri = R.springInner;
  const ro = ri + SPRING_PITCH * WOUND_TURNS;
  const wi = R.springOuter - SPRING_PITCH * RELAXED_TURNS;
  // (radius, angle) at arc-length fraction s. The outer end is hooked to the
  // drum at angle 0; the inner end is hooked to the arbor.
  const main = bend(
    materials.Spring,
    "main",
    wound,
    `float rw = sqrt(mix(${f(ri * ri)}, ${f(ro * ro)}, s));
     float ru = sqrt(mix(${f(wi * wi)}, ${f(R.springOuter ** 2)}, s));
     float aw = 6.2831853 * (${f(WOUND_TURNS)} - (rw - ${f(ri)}) / ${f(SPRING_PITCH)});
     float au = 6.2831853 * (${f(RELAXED_TURNS)} - (ru - ${f(wi)}) / ${f(SPRING_PITCH)});
     return vec2(mix(ru, rw, uBend), mix(au, aw, uBend));`,
  );
  const mainSpring = new THREE.Mesh(ribbon(1500, 0.062, 1.15), main);

  // The inner end turns with the balance, the outer end is pinned to the cock.
  const hair = bend(
    materials.HairSpring,
    "hair",
    twist,
    `return vec2(mix(${f(HAIRSPRING.inner)}, ${f(HAIRSPRING.outer)}, s), 6.2831853 * ${f(HAIRSPRING.turns)} * s + uBend * (1. - s));`,
  );
  const hairSpring = new THREE.Mesh(ribbon(900, 0.045, 0.24), hair);

  for (const m of [mainSpring, hairSpring]) m.frustumCulled = false;
  return { mainSpring, hairSpring, wound, twist };
}
