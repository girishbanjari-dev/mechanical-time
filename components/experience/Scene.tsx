"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Backdrop, LensFlare, Sun } from "@/components/environment/Backdrop";
import { Dust, LightShafts } from "@/components/environment/Atmosphere";
import { Floor } from "@/components/environment/Floor";
import { Hall } from "@/components/environment/Hall";
import { LabelProjector } from "@/components/ui/PartLabels";
import { Watch } from "@/components/watch/Watch";
import { QUALITY } from "@/lib/quality";
import { useExperience } from "@/lib/store";
import { CameraRig } from "./CameraRig";
import { Effects } from "./Effects";
import { Lighting } from "./Lighting";

export function Scene() {
  const tier = useExperience((s) => s.tier);
  const quality = QUALITY[tier];
  const [sun, setSun] = useState<THREE.Mesh | null>(null);
  const invalidate = useThree((s) => s.invalidate);

  // With reduced motion the canvas only draws when asked to.
  useEffect(() => {
    const draw = () => invalidate(4);
    window.addEventListener("film:still", draw);
    return () => window.removeEventListener("film:still", draw);
  }, [invalidate]);

  // The set watch must still tell the right time when nothing else moves.
  const ticking = useExperience((s) => s.reducedMotion && s.chapter === "reveal");
  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => invalidate(), 1000);
    return () => clearInterval(id);
  }, [ticking, invalidate]);

  // Shaders compile during the first frames; keep the loader up until they are done.
  const frames = useRef(0);
  useFrame(() => {
    const s = useExperience.getState();
    if (s.ready && !s.painted && ++frames.current > 2) s.set({ painted: true });
  });

  return (
    <>
      <color attach="background" args={["#050302"]} />
      <fogExp2 attach="fog" args={["#1d0f07", 0.021]} />
      <CameraRig />
      <Lighting quality={quality} />
      <Backdrop />
      <Sun ref={setSun} />
      <LensFlare />
      <Hall />
      <Floor key={quality.reflection} reflection={quality.reflection} />
      <LightShafts quality={quality} />
      <Dust key={quality.dust} count={quality.dust} />
      <Suspense fallback={null}>
        <Watch />
      </Suspense>
      <LabelProjector />
      {sun && <Effects key={tier} quality={quality} sun={sun} />}
    </>
  );
}
