import * as THREE from "three";
import { NOISE } from "@/lib/shaders/noise";

/**
 * Black marble computed in world space, so 26 instanced piers never repeat and
 * there is no texture to download. `uReveal` lifts it out of darkness.
 */
export function createStone(o: { color: string; vein: string; roughness: number; veinStrength?: number }, reveal: { value: number }) {
  const m = new THREE.MeshStandardMaterial({ color: o.color, roughness: o.roughness, metalness: 0.15, envMapIntensity: 0.35 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uVein = { value: new THREE.Color(o.vein) };
    s.uniforms.uVeinK = { value: o.veinStrength ?? 1 };
    s.uniforms.uReveal = reveal;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vStone; varying vec3 vStoneN;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec4 stoneP = vec4(position, 1.); vec3 stoneN = normal;
        #ifdef USE_INSTANCING
          stoneP = instanceMatrix * stoneP; stoneN = mat3(instanceMatrix) * stoneN;
        #endif
        vStone = (modelMatrix * stoneP).xyz; vStoneN = mat3(modelMatrix) * stoneN;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vStone; varying vec3 vStoneN; uniform vec3 uVein; uniform float uVeinK; uniform float uReveal; float gStoneR;\n${NOISE}`)
      .replace(
        "#include <map_fragment>",
        `{
          vec3 n = abs(vStoneN);
          vec2 p = n.x > n.y && n.x > n.z ? vStone.zy : (n.y > n.z ? vStone.xz : vStone.xy);
          p = p * .27 + vec2(floor(vStone.z / 5.6) * 3.7, 0.) * step(.5, n.x);
          vec2 w = vec2(fbm(p * 1.3), fbm(p * 1.3 + 19.)) * 1.7;
          float v1 = 1. - abs(2. * fbm(p + w) - 1.);
          float v2 = 1. - abs(2. * fbm(p * 2.7 + w * 1.4 + 31.) - 1.);
          float vein = smoothstep(.975, .999, v1) * (.35 + .65 * smoothstep(.4, .7, fbm(p * 2.1 + 5.))) + .22 * smoothstep(.98, 1., v2);
          float cloud = fbm(p * .8 + w * .5);
          diffuseColor.rgb *= .62 + .75 * cloud;
          diffuseColor.rgb = mix(diffuseColor.rgb, uVein, clamp(vein * uVeinK, 0., 1.) * (.35 + .65 * cloud));
          gStoneR = vein * .15 + (fbm(p * 6.) - .5) * .18;
        }`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + gStoneR, .04, 1.);");
  };
  return m;
}
