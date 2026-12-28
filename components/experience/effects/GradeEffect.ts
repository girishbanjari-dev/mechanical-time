import { BlendFunction, Effect } from "postprocessing";
import { Uniform } from "three";

/** Print-film grade: warm highlights, cool-neutral blacks, vignette, fine grain. */
export class GradeEffect extends Effect {
  constructor() {
    super(
      "Grade",
      /* glsl */ `
      uniform float uTime;
      float gh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 c = inputColor.rgb;
        float l = dot(c, vec3(.2126, .7152, .0722));
        c = mix(vec3(l), c, 0.94);
        c *= mix(vec3(.93, .97, 1.06), vec3(1.03, 1., .93), smoothstep(.02, .55, l));
        c = mix(c, c * c * (3. - 2. * c), .22);
        vec2 v = (uv - .5) * vec2(1.05, 1.);
        c *= 1. - .62 * smoothstep(.28, .88, length(v));
        float g = gh(floor(uv * resolution) + fract(uTime) * 91.7) - .5;
        c += g * .016 * (1. - .6 * l);
        outputColor = vec4(max(c, 0.), inputColor.a);
      }`,
      { blendFunction: BlendFunction.NORMAL, uniforms: new Map([["uTime", new Uniform(0)]]) },
    );
  }
  update(_r: unknown, _i: unknown, dt = 0) {
    this.uniforms.get("uTime")!.value = (this.uniforms.get("uTime")!.value + dt) % 64;
  }
}
