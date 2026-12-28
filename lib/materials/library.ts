import * as THREE from "three";
import { applyFinish, type Finish } from "./finish";
import { dialPrint } from "./dialPrint";

/** Materials by the names used in the GLB. */
export type MaterialName =
  | "CasePolished" | "CaseBrushed" | "PlateSteel" | "BridgeSteel" | "Steel" | "BluedSteel"
  | "Brass" | "Gold" | "HandGold" | "Ruby" | "DialFace" | "SubDial" | "Sapphire" | "Leather" | "Thread" | "Spring" | "HairSpring";

interface MetalSpec {
  color: string;
  roughness: number;
  finish: Finish;
  grain?: number;
  strength?: number;
}

const METALS: Partial<Record<MaterialName, MetalSpec>> = {
  CasePolished: { color: "#ecc794", roughness: 0.08, finish: "polish" },
  CaseBrushed: { color: "#e6c79c", roughness: 0.3, finish: "satin" },
  PlateSteel: { color: "#77736e", roughness: 0.34, finish: "perlage", grain: 0.7 },
  BridgeSteel: { color: "#d6d4d0", roughness: 0.2, finish: "stripes", grain: 0.7 },
  Steel: { color: "#dedbd6", roughness: 0.14, finish: "circular", grain: 0.7 },
  BluedSteel: { color: "#2746a8", roughness: 0.12, finish: "polish" },
  Brass: { color: "#dba75c", roughness: 0.2, finish: "circular", grain: 0.75 },
  Gold: { color: "#efc07c", roughness: 0.15, finish: "circular", grain: 0.6 },
  HandGold: { color: "#f6d6a6", roughness: 0.2, finish: "polish", strength: 0.5 },
  Spring: { color: "#b9bcc4", roughness: 0.2, finish: "polish", strength: 0 },
  HairSpring: { color: "#6f86c9", roughness: 0.18, finish: "polish", strength: 0 },
};

export function createMaterials(): Record<MaterialName, THREE.Material> {
  const out = {} as Record<MaterialName, THREE.Material>;
  for (const [name, m] of Object.entries(METALS) as [MaterialName, MetalSpec][]) {
    out[name] = applyFinish(
      new THREE.MeshPhysicalMaterial({ color: m.color, metalness: 1, roughness: m.roughness, anisotropy: m.grain ?? 0 }),
      m.finish,
      m.strength ?? 1,
    );
  }

  // Hands can point anywhere now that they show the real time, so they keep a
  // little light of their own and never vanish into a dark reflection.
  const hands = out.HandGold as THREE.MeshPhysicalMaterial;
  hands.emissive.set("#ffd9a0");
  hands.emissiveIntensity = 0.42;

  out.Ruby = new THREE.MeshPhysicalMaterial({
    color: "#9c0a2b", metalness: 0, roughness: 0.04, ior: 1.76, clearcoat: 1, clearcoatRoughness: 0.02,
    emissive: "#3a000c", emissiveIntensity: 0.5,
  });

  const print = dialPrint();
  const dial = { map: print, metalness: 0.82, clearcoat: 0.35, clearcoatRoughness: 0.12 };
  out.DialFace = applyFinish(new THREE.MeshPhysicalMaterial({ ...dial, roughness: 0.3, anisotropy: 0.7 }), "guilloche");
  out.SubDial = applyFinish(new THREE.MeshPhysicalMaterial({ ...dial, roughness: 0.28, anisotropy: 0.8 }), "azurage");

  // Pure reflection: black diffuse added over what is behind. Cheaper than
  // transmission, which would render the whole watch a second time.
  out.Sapphire = new THREE.MeshPhysicalMaterial({
    color: "#000000", metalness: 0, roughness: 0.02, ior: 1.42, envMapIntensity: 0.26,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });

  out.Leather = applyFinish(
    new THREE.MeshPhysicalMaterial({ color: "#2a1a11", metalness: 0, roughness: 0.52, clearcoat: 0.18, clearcoatRoughness: 0.45 }),
    "leather",
  );
  out.Thread = new THREE.MeshStandardMaterial({ color: "#a98556", roughness: 0.85 });

  for (const [name, m] of Object.entries(out)) m.name = name;
  return out;
}
