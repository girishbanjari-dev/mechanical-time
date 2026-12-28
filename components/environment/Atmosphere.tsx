"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { NOISE } from "@/lib/shaders/noise";
import type { Quality } from "@/lib/quality";
import { rig } from "@/lib/rig";
import { useExperience } from "@/lib/store";
import { HALL } from "./shared";

/** Slanted sunbeams between the piers, with fog drifting through them. */
export function LightShafts({ quality }: { quality: Quality }) {
  const reduced = useExperience((s) => s.reducedMotion);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uK: { value: 0 } },
        vertexShader: /* glsl */ `
          varying vec2 vUv; varying vec3 vW; varying float vFade;
          void main(){
            vUv = uv; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz;
            vec4 mv = viewMatrix * w; vFade = smoothstep(3., 11., -mv.z);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          varying vec2 vUv; varying vec3 vW; varying float vFade; uniform float uTime; uniform float uK;
          ${NOISE}
          void main(){
            // Multisampling can push UVs slightly outside 0–1, and pow() of a negative is NaN.
            vec2 uv = clamp(vUv, 0., 1.);
            float across = pow(max(1e-4, 1. - abs(uv.x*2.-1.)), 1.6);
            float along = smoothstep(0.,.22,uv.y) * pow(max(1e-4, uv.y), .8);
            float rays = .55 + .45*vnoise1(vUv.x*17. + vW.z*.3);
            float fog = .35 + 1.1*fbm(vW.xy*.28 + vec2(uTime*.03, -uTime*.018) + vW.z*.13);
            gl_FragColor = vec4(vec3(1.,.60,.27) * across * along * rays * fog * vFade * uK, 1.);
          }`,
      }),
    [],
  );
  const shafts = useMemo(() => {
    const all = [
      { x: -4.6, z: -5.5, w: 3.4, tilt: -0.56, turn: 0.1 },
      { x: -2.9, z: -12, w: 4.4, tilt: -0.5, turn: -0.12 },
      { x: -5.6, z: -19, w: 4.6, tilt: -0.56, turn: 0.1 },
      { x: 3.4, z: -9, w: 2.2, tilt: -0.5, turn: 0.2 },
      { x: -1.5, z: -29, w: 6, tilt: -0.48, turn: 0 },
      { x: -5.2, z: -40, w: 7, tilt: -0.5, turn: 0 },
    ];
    return all.slice(0, Math.ceil(all.length * quality.shafts));
  }, [quality.shafts]);

  useFrame(({ clock }) => {
    material.uniforms.uTime.value = reduced ? 0 : clock.elapsedTime;
    material.uniforms.uK.value = 0.16 * rig.light.shafts;
  });

  return (
    <>
      {shafts.map((s, i) => (
        <mesh key={i} position={[s.x, HALL.floor + 9.4, s.z]} rotation={[0, s.turn, s.tilt, "YXZ"]} material={material} renderOrder={2}>
          <planeGeometry args={[s.w, 24]} />
        </mesh>
      ))}
    </>
  );
}

/** Dust. Grains brighten inside the sun's path and blur when close to the lens. */
export function Dust({ count }: { count: number }) {
  const reduced = useExperience((s) => s.reducedMotion);
  const { geometry, material } = useMemo(() => {
    const p = new Float32Array(count * 3);
    const r = new Float32Array(count * 2);
    // Fixed sequence, so every visit gets the same well-behaved cloud.
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < count; i++) {
      const near = i % 3 !== 0;
      p[i * 3] = (rnd() - 0.5) * (near ? 13 : 18);
      p[i * 3 + 1] = HALL.floor + rnd() * (near ? 8 : 12);
      p[i * 3 + 2] = near ? 9 - rnd() * 16 : -5 - rnd() * 30;
      r[i * 2] = rnd();
      r[i * 2 + 1] = rnd();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(p, 3));
    geometry.setAttribute("aRand", new THREE.BufferAttribute(r, 2));
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uScroll: { value: 0 }, uSize: { value: 1 }, uK: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec2 aRand; uniform float uTime, uScroll, uSize; varying float vA; varying float vSoft;
        void main(){
          vec3 p = position; float t = uTime * (.03 + .05*aRand.x);
          p.x += sin(t*3.1 + aRand.y*40.)*.5 + sin(t*1.3+aRand.x*20.)*.3;
          p.y = ${HALL.floor.toFixed(2)} + mod(p.y - (${HALL.floor.toFixed(2)}) + t*.8 + uScroll*(.35+.5*aRand.x), 10.);
          p.z += cos(t*2.3 + aRand.x*30.)*.4;
          vec4 mv = modelViewMatrix * vec4(p,1.); float d = max(-mv.z, .1);
          float near = smoothstep(5., 1.2, d);
          gl_Position = projectionMatrix * mv;
          float s = mix(.012, .03, aRand.y*aRand.y);
          gl_PointSize = clamp(uSize * (s / d + near * .022), 1.1, uSize*.05);
          float off = (p.x + (p.y-2.)*.55 + 1.5)*.35; float beam = exp(-off*off);
          vA = (.16 + .84*beam) * (.35+.65*aRand.x) * mix(1., .16, near) * smoothstep(.35, 1.1, d) * (.6 + .4*sin(uTime*(.6+aRand.x)+aRand.y*50.));
          vSoft = near;
        }`,
      fragmentShader: /* glsl */ `
        varying float vA; varying float vSoft; uniform float uK;
        void main(){ float r = length(gl_PointCoord*2.-1.); float a = mix(exp(-r*r*3.5), smoothstep(1.,.82,r)*(.6+.4*r), vSoft); if(r>1.) discard; gl_FragColor = vec4(vec3(1.,.74,.44)*a*vA*uK, 1.); }`,
    });
    return { geometry, material };
  }, [count]);

  useFrame(({ clock, size, viewport }) => {
    const u = material.uniforms;
    u.uTime.value = reduced ? 0 : clock.elapsedTime;
    u.uScroll.value = rig.t;
    u.uSize.value = size.height * viewport.dpr;
    u.uK.value = 0.5 + 0.7 * rig.light.shafts;
  });
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={3} />;
}
