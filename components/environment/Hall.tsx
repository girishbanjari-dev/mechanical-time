"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { rig } from "@/lib/rig";
import { HALL } from "./shared";
import { createStone } from "./stone";

const TAU = Math.PI * 2;

/** End wall pierced by the oculus. */
function wallGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-30, HALL.floor - 1);
  s.lineTo(30, HALL.floor - 1);
  s.lineTo(30, 34);
  s.lineTo(-30, 34);
  s.closePath();
  const h = new THREE.Path();
  h.absarc(0, HALL.oculusY, HALL.oculusR, 0, TAU, true);
  s.holes.push(h);
  return new THREE.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: false, curveSegments: 96 });
}

/** The oculus is glazed like a wheel: 60 inner teeth, 12 spokes, two rings. */
function wheelGeometry() {
  const s = new THREE.Shape();
  s.absarc(0, 0, HALL.oculusR + 0.05, 0, TAU, false);
  const hole = new THREE.Path();
  const n = 60;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < n; i++) {
    const long = i % 5 === 0;
    const r0 = HALL.oculusR - 0.55;
    const r1 = r0 - (long ? 1.1 : 0.55);
    const w = long ? 0.2 : 0.13;
    for (const [f, r] of [[-0.5, r0], [-w, r0], [-w * 0.8, r1], [w * 0.8, r1], [w, r0]] as const) {
      const a = ((i + f) / n) * TAU;
      pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
    }
  }
  hole.setFromPoints(pts.reverse());
  s.holes.push(hole);
  return new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: false, curveSegments: 90 });
}

function ribGeometry() {
  // Half-round rib with a stepped section, springing from pier to pier.
  const outer = HALL.halfWidth + 0.6;
  const inner = HALL.halfWidth - 0.75;
  const s = new THREE.Shape();
  s.absarc(0, 0, outer, 0, Math.PI, false);
  s.absarc(0, 0, inner, Math.PI, 0, true);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 2, curveSegments: 40 });
  g.translate(0, 0, -0.45);
  return g;
}

/** A nave of black marble piers leading to a clock-wheel window. */
export function Hall() {
  const piers = useRef<THREE.InstancedMesh>(null);
  const fins = useRef<THREE.InstancedMesh>(null);
  const ribs = useRef<THREE.InstancedMesh>(null);
  const strips = useRef<THREE.InstancedMesh>(null);
  const caps = useRef<THREE.InstancedMesh>(null);
  const wheel = useRef<THREE.Group>(null);
  const iris = useRef<THREE.Mesh>(null);
  const washes = useRef<THREE.PointLight[]>([]);

  const res = useMemo(() => {
    const reveal = { value: 0 };
    return {
      reveal,
      stone: createStone({ color: "#191614", vein: "#b08a5c", roughness: 0.3, veinStrength: 0.38 }, reveal),
      wall: wallGeometry(),
      wheel: wheelGeometry(),
      rib: ribGeometry(),
      strip: new THREE.MeshBasicMaterial({ color: "#ffb265", toneMapped: false }),
      bronze: new THREE.MeshStandardMaterial({ color: "#6d4a28", roughness: 0.34, metalness: 1, envMapIntensity: 0.6 }),
      frame: new THREE.MeshStandardMaterial({ color: "#120d09", roughness: 0.5, metalness: 0.6 }),
    };
  }, []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const pierH = HALL.springLine - HALL.floor;
    for (let i = 0; i < HALL.bays; i++) {
      const z = HALL.firstBay - i * HALL.baySpacing;
      ribs.current!.setMatrixAt(i, m.makeTranslation(0, HALL.springLine, z));
      for (const side of [-1, 1]) {
        const k = i * 2 + (side > 0 ? 1 : 0);
        const x = side * HALL.halfWidth;
        piers.current!.setMatrixAt(k, m.makeTranslation(x, HALL.floor + pierH / 2, z));
        // Slim fins behind each pier give the walls depth without clutter.
        for (let f = 0; f < 3; f++)
          fins.current!.setMatrixAt(k * 3 + f, m.makeTranslation(x + side * (1.9 + f * 1.05), HALL.floor + 10, z - 1.4 - f * 0.55));
        strips.current!.setMatrixAt(k, m.makeTranslation(x - side * 0.5, HALL.floor + pierH / 2, z - 1.12));
        caps.current!.setMatrixAt(k * 2, m.makeTranslation(x, HALL.floor + 0.14, z));
        caps.current!.setMatrixAt(k * 2 + 1, m.makeTranslation(x, HALL.springLine - 0.1, z));
      }
    }
    for (const r of [piers, fins, ribs, strips, caps]) {
      r.current!.instanceMatrix.needsUpdate = true;
      r.current!.computeBoundingSphere();
    }
  }, []);

  useFrame(() => {
    const { reveal, iris: open, turn } = rig.hall;
    res.reveal.value = reveal;
    res.strip.color.set("#ff9d4a").multiplyScalar(0.02 + 2.3 * reveal);
    washes.current.forEach((l, i) => (l.intensity = (i === 0 ? 30 : 160) * (0.06 + reveal)));
    if (wheel.current) wheel.current.rotation.z = turn;
    if (iris.current) iris.current.scale.setScalar(Math.max(0.05, open));
  });

  const pierH = HALL.springLine - HALL.floor;
  return (
    <group>
      <instancedMesh ref={piers} args={[undefined, undefined, HALL.bays * 2]} material={res.stone}>
        <boxGeometry args={[1.25, pierH, 2]} />
      </instancedMesh>
      <instancedMesh ref={fins} args={[undefined, undefined, HALL.bays * 6]} material={res.stone}>
        <boxGeometry args={[0.32, 26, 0.9]} />
      </instancedMesh>
      <instancedMesh ref={ribs} args={[res.rib, res.stone, HALL.bays]} />
      <instancedMesh ref={strips} args={[undefined, undefined, HALL.bays * 2]} material={res.strip}>
        <boxGeometry args={[0.05, pierH - 0.6, 0.05]} />
      </instancedMesh>
      <instancedMesh ref={caps} args={[undefined, undefined, HALL.bays * 4]} material={res.bronze}>
        <boxGeometry args={[1.45, 0.24, 2.2]} />
      </instancedMesh>

      <mesh geometry={res.wall} material={res.stone} position={[0, 0, HALL.endZ - 1]} />
      <group ref={wheel} position={[0, HALL.oculusY, HALL.endZ + 1.2]}>
        <mesh geometry={res.wheel} material={res.frame} />
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} rotation-z={(i * Math.PI) / 6} position-z={0.35} material={res.frame}>
            <boxGeometry args={[0.12, HALL.oculusR * 2, 0.3]} />
          </mesh>
        ))}
        {[3.1, 5.9].map((r) => (
          <mesh key={r} position-z={0.35} material={res.frame}>
            <torusGeometry args={[r, 0.13, 6, 96]} />
          </mesh>
        ))}
      </group>
      {/* Shutter: dark until the last scene opens it like a lens. */}
      <mesh ref={iris} position={[0, HALL.oculusY, HALL.endZ + 0.6]}>
        <ringGeometry args={[HALL.oculusR, HALL.oculusR * 30, 96, 1]} />
        <meshBasicMaterial color="#030201" fog={false} />
      </mesh>

      {[
        [0, 3, -4],
        [-6, 1.5, -20],
        [6, 1.5, -30],
        [0, 5, -40],
      ].map((p, i) => (
        <pointLight
          key={i}
          ref={(l) => {
            if (l) washes.current[i] = l;
          }}
          position={p as [number, number, number]}
          color="#ffae6b"
          distance={34}
          decay={1.7}
        />
      ))}
    </group>
  );
}
