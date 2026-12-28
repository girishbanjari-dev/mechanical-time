"use client";

import { MeshReflectorMaterial } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { HALL } from "./shared";
import { createStone } from "./stone";

/** Polished black stone. Phones get the stone without a live reflection. */
export function Floor({ reflection }: { reflection: number }) {
  const plain = useMemo(() => createStone({ color: "#0c0a09", vein: "#6b4a2a", roughness: 0.42, veinStrength: 0.12 }, { value: 0 }), []);
  const wear = useMemo(() => (reflection ? floorRoughness() : null), [reflection]);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, HALL.floor, -7]} receiveShadow material={reflection ? undefined : plain}>
      <planeGeometry args={[46, 118]} />
      {reflection > 0 && (
        <MeshReflectorMaterial
          resolution={reflection}
          blur={[260, 60]}
          mixBlur={1.1}
          mixStrength={9}
          mixContrast={1}
          mirror={0}
          depthScale={0}
          color="#15110e"
          metalness={0.55}
          roughness={0.75}
          roughnessMap={wear}
          envMapIntensity={0.12}
        />
      )}
    </mesh>
  );
}

/** Slab joints and polish marks, as a roughness map that also breaks up the mirror. */
function floorRoughness() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgb(0,150,0)";
  g.fillRect(0, 0, 512, 512);
  let s = 11;
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 260; i++) {
    const x = r() * 512;
    const y = r() * 512;
    const rad = 14 + r() * 70;
    const v = r() > 0.5 ? 205 : 95;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, `rgba(0,${v},0,.16)`);
    grd.addColorStop(1, `rgba(0,${v},0,0)`);
    g.fillStyle = grd;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.strokeStyle = "rgb(0,255,0)";
  g.lineWidth = 1.4;
  g.strokeRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(46 / 5.6, 118 / 5.6);
  t.anisotropy = 8;
  return t;
}
