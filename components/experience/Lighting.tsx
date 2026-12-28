"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { rig } from "@/lib/rig";
import type { Quality } from "@/lib/quality";

/** Product lighting: a low sun behind, one warm key, a cool-neutral fill. */
export function Lighting({ quality }: { quality: Quality }) {
  const key = useRef<THREE.DirectionalLight>(null);
  const rimL = useRef<THREE.SpotLight>(null);
  const fill = useRef<THREE.DirectionalLight>(null);
  const scene = useThree((s) => s.scene);

  useFrame(() => {
    const l = rig.light;
    if (key.current) key.current.intensity = 3.4 * l.key;
    if (rimL.current) rimL.current.intensity = 230 * l.rim;
    if (fill.current) fill.current.intensity = 0.7 * l.fill;
    scene.environmentIntensity = l.env;
    // Turning the studio around the watch makes highlights glide over the metal.
    scene.environmentRotation.set(0, l.envTurn, 0);
  });

  return (
    <>
      <directionalLight
        ref={key}
        position={[-5.5, 7, 6.5]}
        color="#ffe4c4"
        castShadow
        shadow-mapSize={[quality.shadowMap, quality.shadowMap]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.012}
        shadow-radius={5}
      >
        <orthographicCamera attach="shadow-camera" args={[-5, 5, 5, -5, 1, 22]} />
      </directionalLight>
      <spotLight ref={rimL} position={[4.5, 4.5, -8]} angle={0.7} penumbra={1} color="#ffc88f" decay={2} />
      <directionalLight ref={fill} position={[6, 1, 7]} color="#c8d2e6" />

      {/* A photographer's studio, rendered once into a cube map. */}
      <Environment resolution={512} frames={1}>
        <color attach="background" args={["#040302"]} />
        {/* Overhead strip bank: long clean highlights on polished bevels */}
        {[-3, -1, 1, 3].map((x) => (
          <Lightformer key={x} form="rect" intensity={3.2} color="#fff1de" position={[x * 1.6, 6, 0.5]} rotation-x={Math.PI / 2} scale={[0.55, 9, 1]} />
        ))}
        {/* Golden key, camera left */}
        <Lightformer form="rect" intensity={7} color="#ffd6a3" position={[-7, 2.4, 3.5]} target={[0, 0, 0]} scale={[2.4, 6, 1]} />
        <Lightformer form="rect" intensity={2.2} color="#ffae66" position={[-6, -1.5, -5]} target={[0, 0, 0]} scale={[1, 5, 1]} />
        {/* Cool edge, camera right */}
        <Lightformer form="rect" intensity={2.6} color="#dfe8ff" position={[7, 1.5, 2]} target={[0, 0, 0]} scale={[0.7, 7, 1]} />
        {/* Large soft front card, broken by dark flags so flat metal has contrast */}
        <Lightformer form="rect" intensity={1.5} color="#fff3e4" position={[1.5, 4.2, 8]} target={[0, 0, 0]} scale={[8, 2.6, 1]} />
        <Lightformer form="rect" intensity={0.5} color="#ffe9d2" position={[-2.5, -1.5, 8]} target={[0, 0, 0]} scale={[1.2, 5, 1]} />
        {/* Faint front wall, so dark dials and hands still have something to reflect */}
        <Lightformer form="rect" intensity={0.22} color="#ffe6cc" position={[0, 0.5, 10]} target={[0, 0, 0]} scale={[16, 9, 1]} />
        {/* Sun */}
        <Lightformer form="circle" intensity={14} color="#ffc27a" position={[0, 1.2, -9]} target={[0, 0, 0]} scale={2.2} />
        {/* Floor bounce */}
        <Lightformer form="rect" intensity={0.35} color="#b8703a" position={[0, -5, 0]} rotation-x={-Math.PI / 2} scale={[12, 12, 1]} />
      </Environment>
    </>
  );
}
