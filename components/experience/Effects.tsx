"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, GodRays, N8AO, ToneMapping } from "@react-three/postprocessing";
import { KernelSize, ToneMappingMode, type DepthOfFieldEffect } from "postprocessing";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { Quality } from "@/lib/quality";
import { rig } from "@/lib/rig";
import { focusPoint } from "./CameraRig";
import { createCleanFramePass } from "./effects/cleanFramePass";
import { GradeEffect } from "./effects/GradeEffect";
import { ScrollBlurEffect } from "./effects/ScrollBlurEffect";

export function Effects({ quality, sun }: { quality: Quality; sun: THREE.Mesh }) {
  const dof = useRef<DepthOfFieldEffect>(null);
  const camera = useThree((s) => s.camera);
  const grade = useMemo(() => new GradeEffect(), []);
  const cleanFrame = useMemo(() => createCleanFramePass(), []);
  const scrollBlur = useMemo(() => new ScrollBlurEffect(), []);

  useFrame(() => {
    const distance = camera.position.distanceTo(focusPoint);
    if (dof.current) {
      const coc = dof.current.cocMaterial;
      coc.worldFocusDistance = distance;
      coc.worldFocusRange = rig.camera.sharp * (1 + 2 * rig.explore.on);
      dof.current.bokehScale = rig.camera.bokeh;
    }
    scrollBlur.uniforms.get("uAmount")!.value = THREE.MathUtils.clamp(rig.velocity * 0.012, -0.03, 0.03);
    scrollBlur.uniforms.get("uFocus")!.value = distance;
  }, -1);

  return (
    <EffectComposer autoClear={false} multisampling={quality.multisampling} enableNormalPass={false}>
      <primitive object={cleanFrame} dispose={null} />
      {quality.ao ? <N8AO halfRes aoRadius={0.5} distanceFalloff={0.6} intensity={2.4} quality="medium" /> : <></>}
      {quality.scrollBlur ? <primitive object={scrollBlur} dispose={null} /> : <></>}
      <GodRays
        sun={sun}
        samples={quality.godraySamples}
        resolutionScale={quality.godrayScale}
        density={0.96}
        decay={0.955}
        weight={0.42}
        exposure={0.2}
        clampMax={1}
        kernelSize={KernelSize.SMALL}
        blur
      />
      {quality.dof ? <DepthOfField ref={dof} worldFocusDistance={12} worldFocusRange={4} bokehScale={3} resolutionScale={0.6} /> : <></>}
      <Bloom mipmapBlur luminanceThreshold={1.05} luminanceSmoothing={0.35} intensity={0.75} radius={0.72} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <primitive object={grade} dispose={null} />
    </EffectComposer>
  );
}
