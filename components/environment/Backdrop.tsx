"use client";

import { useFrame } from "@react-three/fiber";
import { forwardRef, useMemo } from "react";
import * as THREE from "three";
import { NOISE } from "@/lib/shaders/noise";
import { rig } from "@/lib/rig";
import { HALL } from "./shared";

const vertex = /* glsl */ `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

/** Matte painting outside the window: alpine ridges in golden-hour haze. */
export function Backdrop() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uSun: { value: 1 } },
        vertexShader: vertex,
        fragmentShader: /* glsl */ `
          varying vec2 vP; uniform float uTime; uniform float uSun;
          ${NOISE}
          float ridge(float x, float f, float seed){
            float s = 0., a = 1.;
            for(int i=0;i<6;i++){ float n = 1. - abs(2.*vnoise1(x*f + seed) - 1.); s += a*n*n; a *= .46; f *= 2.07; seed += 13.7; }
            return s;
          }
          void main(){
            vec2 p = vP; float d = length(p);
            float h = clamp((p.y + 14.) / 34., 0., 1.);
            vec3 sky = mix(vec3(1.25,.52,.17), vec3(.42,.2,.13), smoothstep(.2,.75,h));
            sky = mix(sky, vec3(.10,.075,.09), smoothstep(.6,1.,h));
            vec2 cp = vec2(p.x*.045 + uTime*.004, p.y*.17);
            float c = fbm(cp*2.2 + fbm(cp*3.)*1.2);
            float lit = smoothstep(.42,.75,c);
            sky += lit * vec3(.9,.42,.16) * exp(-d*.07) * 1.1;
            sky *= 1. - .35*smoothstep(.5,.85,c)*smoothstep(4.,14.,d);
            sky += vec3(1.5,.72,.28) * exp(-d*.26) * 1.7;
            vec3 col = sky;
            for(int i=0;i<4;i++){
              float k = float(i);
              float y = -4.6 - k*1.9 + ridge(p.x, .055 + k*.022, 3.1 + k*41.) * (4.2 - k*.55) - 1.6;
              float m = smoothstep(.0,.10, y - p.y);
              float snow = smoothstep(.52,.7, vnoise(p*vec2(1.4,2.6)+k*9.) + (p.y+5.)*.05) * (1.-k*.28);
              vec3 rock = mix(vec3(.62,.27,.12), vec3(.035,.022,.02), k/3.);
              rock += snow * vec3(.42,.2,.09) * (1. - k*.3);
              float haze = exp(-(y-p.y)*.22);
              rock = mix(rock, vec3(1.05,.45,.16)*(1.-k*.22), haze*.5*(1.-k*.18));
              col = mix(col, rock, m);
            }
            gl_FragColor = vec4(col * uSun * .42, 1.);
          }`,
      }),
    [],
  );
  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uSun.value = 0.25 + 0.75 * rig.light.sun;
  });
  return (
    <mesh position={[0, HALL.oculusY, HALL.endZ - 14]} material={material}>
      <planeGeometry args={[120, 60]} />
    </mesh>
  );
}

/** The low sun. The god-ray pass reads this mesh, so its rays really are cut by the watch. */
export const Sun = forwardRef<THREE.Mesh>(function Sun(_, ref) {
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ffbf73", transparent: true, depthWrite: false, fog: false, toneMapped: false }),
    [],
  );
  useFrame(() => {
    material.color.set("#ffb766").multiplyScalar(0.2 + 2.2 * rig.light.sun);
  });
  return (
    <mesh ref={ref} position={[0, HALL.oculusY + 0.6, HALL.endZ - 10]} material={material} frustumCulled={false}>
      <circleGeometry args={[1.9, 48]} />
    </mesh>
  );
});

/** Anamorphic streak and glow around the sun, faded out as the watch covers it. */
export function LensFlare() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uK: { value: 0 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv*2.-1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
        fragmentShader: /* glsl */ `
          varying vec2 vUv; uniform float uK;
          void main(){
            float core = exp(-abs(vUv.y)*95.) * exp(-abs(vUv.x)*4.2);
            float thin = exp(-abs(vUv.y)*420.) * exp(-abs(vUv.x)*2.1);
            float halo = exp(-length(vUv*vec2(3.2,1.))*7.) * .12;
            vec3 c = vec3(1.,.55,.22)*core*.35 + vec3(1.,.78,.5)*thin*.5 + vec3(1.,.5,.2)*halo;
            c *= smoothstep(1.,.75,abs(vUv.x))*smoothstep(1.,.6,abs(vUv.y));
            gl_FragColor = vec4(c*uK, 1.);
          }`,
      }),
    [],
  );
  useFrame(() => {
    material.uniforms.uK.value = 0.55 * rig.light.sun * (0.35 + 0.65 * rig.hall.iris);
  });
  return (
    <mesh position={[0, HALL.oculusY + 0.6, HALL.endZ - 9]} material={material} renderOrder={-1}>
      <planeGeometry args={[74, 24]} />
    </mesh>
  );
}
