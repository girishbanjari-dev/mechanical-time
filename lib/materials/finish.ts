import type { MeshPhysicalMaterial, WebGLProgramParametersWithUniforms } from "three";
import { NOISE } from "../shaders/noise";

/**
 * Watchmaking surface finishes as GLSL.
 *
 * Flat parts carry UVs in millimetres (one UV unit = 40 mm), so each finish is
 * computed at any magnification instead of being read from a texture. That is
 * what keeps macro shots sharp without 8K maps. Detail finer than a pixel fades
 * out, so nothing shimmers.
 */
export type Finish = "polish" | "stripes" | "perlage" | "circular" | "satin" | "guilloche" | "azurage" | "leather";

const HEADER = /* glsl */ `
${NOISE}
uniform float uFinish;
vec2 gFinish; float gRough; float gCavity; float gInk = 0.; vec2 gGrain; float gGrainOn;
float detail(float freq, vec2 p){ float w = max(length(dFdx(p)), length(dFdy(p))) * freq; return 1. - smoothstep(.25, .9, w); }
/** Hairline scratches, dust and fingerprints: what stops metal looking like CGI. */
float wear(vec2 p){
  float smudge = smoothstep(.35, .85, fbm(p * .55 + 3.1));
  float grease = smoothstep(.5, .8, fbm(p * 2.3 + 9.7));
  return .10 * smudge + .05 * grease;
}
vec2 hairlines(vec2 p){
  vec2 g = vec2(0.);
  for(int i=0;i<3;i++){
    float a = 1.1 + float(i)*2.17; vec2 d = vec2(cos(a), sin(a));
    float u = dot(p, vec2(-d.y, d.x)) + .35*vnoise(p*.22+float(i)*5.); float v = dot(p, d);
    float id = floor(u*3.2); float h = hash11(id+float(i)*31.);
    float l = smoothstep(.06, .0, abs(fract(u*3.2)-h)) * step(.8, hash21(vec2(id, floor(v*.28+h*9.))));
    g += vec2(-d.y, d.x) * l * .06 * detail(30., p);
  }
  return g;
}
`;

const BODY: Record<Finish, string> = {
  polish: `gFinish = hairlines(p); gRough = wear(p);`,

  // Côtes de Genève: overlapping passes of an abrasive wheel.
  stripes: `
    vec2 q = mat2(.819,-.574,.574,.819) * p;
    float s = fract(q.x / 1.55) - .5;
    float arc = q.y + s * s * 1.1;
    gFinish = mat2(.819,.574,-.574,.819) * vec2(s * .17 * detail(1.2, p), (vnoise1(arc * 26.) - .5) * .10 * detail(26., p));
    gRough = wear(p) + .08 * vnoise1(arc * 14.);
    gGrain = mat2(.819,.574,-.574,.819) * vec2(0., 1.); gGrainOn = .55;`,

  // Perlage: overlapping spots ground with a turning peg.
  perlage: `
    float d0 = 9.; vec2 dir = vec2(0.); float best = -1e9;
    vec2 cell = floor(p / .82);
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
      vec2 c = cell + vec2(float(i), float(j));
      vec2 o = (c + .5 + .04*(hash22(c)-.5)) * .82 - p;
      float pr = c.x + c.y * 97.; float l = length(o);
      if(l < .62 && pr > best){ best = pr; d0 = l; dir = -o / max(l, 1e-4); }
    }
    float k = detail(1.6, p);
    gFinish = dir * (.018 + .05 * (vnoise1(d0 * 46.) - .5) * detail(40., p)) * k;
    gRough = wear(p) + .06 * smoothstep(.5, .62, d0) * k;
    gCavity = 1. - .22 * smoothstep(.56, .62, d0) * k;
    gGrain = dir; gGrainOn = .3 * k;`,

  // Circular graining on wheels, sunburst on the ratchet and crown wheels.
  circular: `
    float r = length(p); vec2 rd = p / max(r, 1e-3);
    gFinish = rd * (vnoise1(r * 34.) - .5) * .16 * detail(34., p) + hairlines(p) * .5;
    gRough = wear(p); gGrain = rd; gGrainOn = .75 * smoothstep(.1, .5, r);`,

  satin: `
    float line = vnoise1(vUv.y * 2600.) * .5 + vnoise1(vUv.y * 5200. + 9.) * .5;
    gRough = (line - .5) * .07 * detail(2600., vUv.yy);`,

  // Engine-turned dial: waves cut on a rose engine, radiating from the centre.
  guilloche: `
    float r = length(p); float th = atan(p.y, p.x);
    vec2 rd = p / max(r, 1e-3); vec2 tg = vec2(-rd.y, rd.x);
    float n = 72.; float ph = r * 7.2; float wob = .32 * sin(ph);
    float c = th * n + wob * 3.1416;
    float k = smoothstep(1.2, 2.4, r) * (1. - smoothstep(11.9, 12.05, r));
    float f = detail(n / 6.283 / max(r, 1.) * 2., p) * k;
    float slopeT = cos(c) ; float slopeR = cos(c) * cos(ph) * .55;
    gFinish = (tg * slopeT + rd * slopeR) * .30 * f;
    gCavity = 1. - .42 * (.5 - .5 * sin(c)) * f;
    // Minute track ring: fine sunburst.
    gFinish += tg * (vnoise1(th * 420.) - .5) * .05 * (1. - k) * detail(28., p);
    gRough = wear(p) * .6 + .12 * (1. - k); gGrain = rd; gGrainOn = .5 * (1. - k);`,

  // Concentric turning on the small seconds dial.
  azurage: `
    vec2 c = p - vec2(0., -6.2); float r = length(c); vec2 rd = c / max(r, 1e-3);
    float k = 1. - smoothstep(2.62, 2.68, r);
    gFinish = rd * sin(r * 62.) * .34 * detail(12., p) * k;
    gCavity = 1. - .25 * k; gRough = wear(p) * .5; gGrain = rd; gGrainOn = .7;`,

  leather: `
    vec2 q = vUv * 40. * 1.35; vec2 ip = floor(q), fp = fract(q); float f1 = 8., f2 = 8.; vec2 m = vec2(0.);
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = vec2(float(i),float(j)); vec2 o = hash22(ip+g); vec2 d = g+o-fp; float l = dot(d,d); if(l<f1){ f2=f1; f1=l; m=d; } else if(l<f2) f2=l; }
    float e = sqrt(f2) - sqrt(f1); float crack = 1. - smoothstep(.0, .22, e);
    float k = detail(1.6, q);
    gFinish = (m * .55 + (vec2(vnoise(q*9.), vnoise(q*9.+40.)) - .5) * .35) * k;
    gRough = .12 * fbm(q) + .1 * crack; gCavity = 1. - .5 * crack * k;`,
};

export function applyFinish(material: MeshPhysicalMaterial, finish: Finish, strength = 1) {
  const grain = material.anisotropy > 0;
  // Turned and ground patterns belong on faces that lie flat, not on edges.
  const planar = finish !== "polish" && finish !== "satin" && finish !== "leather";
  material.defines = { ...material.defines, USE_UV: "" };
  material.customProgramCacheKey = () => `finish-${finish}-${grain}`;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uFinish = { value: strength };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vAxisX; varying vec3 vAxisY;")
      .replace(
        "#include <defaultnormal_vertex>",
        "#include <defaultnormal_vertex>\nvAxisX = normalize(normalMatrix * vec3(1.,0.,0.)); vAxisY = normalize(normalMatrix * vec3(0.,1.,0.));",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vAxisX; varying vec3 vAxisY;\n${HEADER}`)
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        {
          vec2 p = (vUv - .5) * 40.;
          gFinish = vec2(0.); gRough = 0.; gCavity = 1.; gGrain = vec2(1.,0.); gGrainOn = 0.;
          ${BODY[finish]}
          ${finish === "guilloche" || finish === "azurage" ? "gInk = smoothstep(.3, .55, dot(diffuseColor.rgb, vec3(.333)));" : ""}
          gFinish *= 1. - gInk; gCavity = mix(gCavity, 1., gInk); gGrainOn *= 1. - gInk;
          diffuseColor.rgb *= gCavity;
        }`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + gRough * uFinish, .03, 1.);",
      )
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - .9 * gInk;")
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        vec3 finishBase = normal;
        float lying = ${planar} ? smoothstep(.7, .97, abs(dot(normal, normalize(cross(vAxisX, vAxisY))))) : 1.;
        gFinish *= lying;
        normal = normalize(normal - (vAxisX * gFinish.x + vAxisY * gFinish.y) * uFinish);`,
      )
      .replace(
        "#include <lights_physical_fragment>",
        `#include <lights_physical_fragment>
        #ifdef USE_ANISOTROPY
          {
            // Grain direction comes from the finish, not the UV layout. It only
            // applies to faces that lie flat, not to bevels and edges.
            vec3 gt = vAxisX * gGrain.x + vAxisY * gGrain.y;
            float flatness = smoothstep(.9, .985, abs(dot(finishBase, normalize(cross(vAxisX, vAxisY)))));
            material.anisotropy = clamp(anisotropyVector.x * gGrainOn * flatness, 0., 1.);
            material.alphaT = mix(pow2(material.roughness), 1., pow2(material.anisotropy));
            gt = normalize(gt - normal * dot(gt, normal) + 1e-5);
            material.anisotropyT = gt; material.anisotropyB = normalize(cross(normal, gt));
          }
        #endif`,
      );
  };
  return material;
}
