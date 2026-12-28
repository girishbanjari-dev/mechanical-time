"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { assetUrl } from "@/lib/assetUrl";
import { createMaterials, type MaterialName } from "@/lib/materials/library";
import { solveMovement, type MovementState } from "@/lib/mechanics/kinematics";
import { POS, Z } from "@/lib/mechanics/layout";
import { rotorAt } from "@/lib/mechanics/rotor";
import { startSecondsFor } from "@/lib/mechanics/wallClock";
import { live, rig } from "@/lib/rig";
import { useExperience } from "@/lib/store";
import { PART_NAMES, partConfig, type PartName } from "./parts";
import { createSprings } from "./springs";

export const MODEL_URL = assetUrl("/models/watch.glb");
/** One scene unit is one centimetre. */
export const WATCH_SCALE = 0.1;
/** Hours already in the mainspring when the film starts. */
const STORED_TURNS = 2.5;

/** The assembled watch's transform, shared with the camera and the labels. */
export const watchMatrix = new THREE.Matrix4();
export const partObjects = new Map<PartName, THREE.Object3D>();

interface Bound {
  name: PartName;
  object: THREE.Object3D;
  home: THREE.Vector3;
  seed: number;
}

const smooth = (x: number) => x * x * (3 - 2 * x);
const e = new THREE.Euler();
const q = new THREE.Quaternion();
const axisX = new THREE.Vector3(1, 0, 0);
const axisZ = new THREE.Vector3(0, 0, 1);

export function Watch() {
  const { scene } = useGLTF(MODEL_URL, false, true);
  const group = useRef<THREE.Group>(null);
  const reduced = useExperience((s) => s.reducedMotion);
  const set = useExperience((s) => s.set);

  const model = useMemo(() => {
    const root = scene.clone(true);
    const materials = createMaterials();
    const springs = createSprings(materials);

    const add = (name: PartName, mesh: THREE.Mesh, x: number, y: number, z: number) => {
      const o = new THREE.Group();
      o.name = name;
      o.position.set(x, y, z);
      o.add(mesh);
      root.add(o);
    };
    add("MainSpring", springs.mainSpring, ...POS.barrel, Z.barrel - 0.1);
    add("HairSpring", springs.hairSpring, ...POS.balance, Z.hairspring);

    const parts: Bound[] = [];
    PART_NAMES.forEach((name, i) => {
      const object = root.getObjectByName(name);
      if (!object) throw new Error(`watch.glb has no part named "${name}"`);
      parts.push({ name, object, home: object.position.clone(), seed: i * 1.713 });
    });

    root.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o === springs.mainSpring || o === springs.hairSpring) return;
      const key = (o.material as THREE.Material).name as MaterialName;
      o.material = materials[key] ?? materials.Steel;
      const glass = key === "Sapphire";
      o.castShadow = !glass && key !== "Ruby" && key !== "Thread";
      o.receiveShadow = !glass;
      if (glass) o.renderOrder = 5;
    });
    return { root, materials, springs, parts };
  }, [scene]);

  useEffect(() => {
    // Registered here, not in useMemo, so labels follow the copy that is on screen.
    for (const p of model.parts) partObjects.set(p.name, p.object);
    set({ ready: true });
    return () => {
      Object.values(model.materials).forEach((m) => m.dispose());
      model.springs.mainSpring.geometry.dispose();
      model.springs.hairSpring.geometry.dispose();
    };
  }, [model, set]);

  useFrame(({ clock }, delta) => {
    const g = group.current;
    if (!g) return;
    const { movement: m, watch: w, explore: x } = rig;
    const now = reduced ? 0 : clock.elapsedTime;
    // Between scrolls the movement keeps running at the current rate.
    if (!reduced) live.idle += Math.min(delta, 0.1) * m.rate;

    const time = m.time + live.idle;
    const s: MovementState = solveMovement({
      time,
      free: m.free,
      amplitude: m.amplitude,
      crownTurns: m.crownTurns,
      ...rotorAt(m.rotor),
      storedTurns: STORED_TURNS,
      startSeconds: startSecondsFor(m.set, time),
    });
    live.reserveHours = s.reserveHours;
    live.beats = s.beats;
    live.shownSeconds = (-s.hourHand / (Math.PI * 2)) * 43200;
    model.springs.wound.value = s.wound;
    model.springs.twist.value = s.balance;

    for (const p of model.parts) {
      const c = partConfig(p.name);
      const st = rig.parts[p.name];
      const strap = p.name === "StrapUpper" || p.name === "StrapLower";
      const fit = st.fit * (1 - smooth(x.apart) * x.on * (strap ? 1 : 0.92));
      const off = 1 - smooth(fit);
      const clear = c.clear ? smooth(st.clear) : 0;
      const o = p.object;
      const float = off * (1 - clear) * w.drift;
      const cx = c.clear ?? c.apart;
      o.position.set(
        p.home.x + off * (c.apart[0] + (cx[0] - c.apart[0]) * clear) + float * 0.5 * Math.sin(now * 0.31 + p.seed),
        p.home.y + off * (c.apart[1] + (cx[1] - c.apart[1]) * clear) + float * 0.8 * Math.sin(now * 0.23 + p.seed * 2.1),
        p.home.z + off * (c.apart[2] + (cx[2] - c.apart[2]) * clear) + float * 0.5 * Math.cos(now * 0.27 + p.seed),
      );
      if (p.name === "Crown") o.position.x += m.crownPull * 1.6;
      const wob = float * 0.05 * Math.sin(now * 0.19 + p.seed * 3.3);
      e.set((c.tumble[0] + wob) * off, (c.tumble[1] - wob) * off, c.tumble[2] * off);
      o.quaternion.setFromEuler(e);
      if (c.spin) o.quaternion.multiply(q.setFromAxisAngle(c.axis === "x" ? axisX : axisZ, s[c.spin]));
    }

    g.rotation.set(w.pitch + x.pitch * x.on, w.yaw + x.yaw * x.on, w.roll, "XYZ");
    g.position.y = w.y + (reduced ? 0 : Math.sin(now * 0.4) * 0.03 * w.drift);
    g.updateMatrixWorld(true);
    watchMatrix.copy(g.matrixWorld);
  }, -3);

  return (
    <group ref={group} scale={WATCH_SCALE}>
      <primitive object={model.root} />
    </group>
  );
}

useGLTF.preload(MODEL_URL, false, true);
