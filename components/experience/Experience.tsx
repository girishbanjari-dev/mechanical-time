"use client";
import "@/lib/materials/safeOutput";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, type RootState } from "@react-three/fiber";
import { useState } from "react";
import * as THREE from "three";
import { QUALITY, lowerTier } from "@/lib/quality";
import { useExperience } from "@/lib/store";
import { Scene } from "./Scene";

/** `?still` freezes the render loop so tests can step it by hand. */
const stepped = () => new URLSearchParams(location.search).has("still");

export default function Experience() {
  const tier = useExperience((s) => s.tier);
  const reduced = useExperience((s) => s.reducedMotion);
  const set = useExperience((s) => s.set);
  const [min, max] = QUALITY[tier].dpr;
  const [scale, setScale] = useState(1);
  const dpr = Math.max(min * 0.8, Math.min(max, window.devicePixelRatio) * scale);

  return (
    <Canvas
      className="!fixed inset-0"
      frameloop={stepped() ? "never" : reduced ? "demand" : "always"}
      dpr={dpr}
      shadows={{ type: THREE.PCFShadowMap }}
      camera={{ fov: 30, near: 0.12, far: 160, position: [0, 0, 19] }}
      gl={{ antialias: false, powerPreference: "high-performance", stencil: false, toneMapping: THREE.NoToneMapping }}
      onCreated={(state: RootState) => {
        state.gl.domElement.addEventListener("webglcontextlost", () => set({ failed: true }));
        if (stepped()) (window as unknown as { __scene?: RootState }).__scene = state;
      }}
      aria-hidden
    >
      {!stepped() && (
        <PerformanceMonitor
          key={tier}
          bounds={(refresh) => (refresh > 90 ? [50, 90] : [45, 58])}
          flipflops={4}
          onChange={({ factor }) => setScale(0.7 + 0.3 * factor)}
          onDecline={() => {
            // Resolution goes first. Effects are only dropped if that was not enough.
            if (scale <= 0.76 && tier !== "low") {
              set({ tier: lowerTier(tier) });
              setScale(1);
            }
          }}
          factor={1}
        />
      )}
      <Scene />
    </Canvas>
  );
}
