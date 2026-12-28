import { BlendFunction, Effect, EffectAttribute } from "postprocessing";
import { Uniform } from "three";

/**
 * Selective motion blur. Fast scrolling streaks the hall, while anything at the
 * watch's distance stays sharp, the way a tracking shot looks on film.
 */
export class ScrollBlurEffect extends Effect {
  constructor() {
    super(
      "ScrollBlur",
      /* glsl */ `
      uniform float uAmount; uniform float uFocus;
      void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
        float away = -getViewZ(depth) - uFocus;
        float k = uAmount * smoothstep(2.5, 9., away);
        if (abs(k) < .0008) { outputColor = inputColor; return; }
        vec3 sum = inputColor.rgb; float n = 1.;
        for (int i = 1; i <= 5; i++) {
          float s = float(i) / 5.;
          for (int j = -1; j <= 1; j += 2) {
            vec2 q = uv + vec2(0., k * s * float(j));
            float d = -getViewZ(readDepth(q)) - uFocus;
            float w = step(2., d); // never smear the watch into the background
            sum += texture2D(inputBuffer, q).rgb * w; n += w;
          }
        }
        outputColor = vec4(sum / n, inputColor.a);
      }`,
      {
        blendFunction: BlendFunction.NORMAL,
        attributes: EffectAttribute.DEPTH | EffectAttribute.CONVOLUTION,
        uniforms: new Map([
          ["uAmount", new Uniform(0)],
          ["uFocus", new Uniform(10)],
        ]),
      },
    );
  }
}
