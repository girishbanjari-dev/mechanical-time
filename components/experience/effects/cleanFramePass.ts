import { ShaderPass } from "postprocessing";
import { ShaderMaterial, Uniform } from "three";

/**
 * Replaces invalid pixels (NaN or infinity) right after the scene is drawn.
 *
 * Bloom and depth of field average neighbouring pixels, and an average that
 * includes one NaN is NaN. A single bad pixel can therefore black out a large
 * block of the screen. The bits are tested directly because graphics drivers
 * may optimise away checks such as `x != x`.
 */
export function createCleanFramePass() {
  const material = new ShaderMaterial({
    name: "CleanFrame",
    uniforms: { inputBuffer: new Uniform(null) },
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: "void main() { gl_Position = vec4(position.xy, 1., 1.); }",
    fragmentShader: /* glsl */ `
      uniform highp sampler2D inputBuffer;
      bool bad(highp vec3 c) {
        uvec3 e = floatBitsToUint(c) & 0x7f800000u;
        return e.x == 0x7f800000u || e.y == 0x7f800000u || e.z == 0x7f800000u;
      }
      void main() {
        ivec2 p = ivec2(gl_FragCoord.xy);
        highp vec4 c = texelFetch(inputBuffer, p, 0);
        if (bad(c.rgb)) {
          ivec2 last = textureSize(inputBuffer, 0) - 1;
          vec3 sum = vec3(0.); float n = 0.;
          for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            highp vec3 s = texelFetch(inputBuffer, clamp(p + 2 * ivec2(i, j), ivec2(0), last), 0).rgb;
            if (!bad(s)) { sum += s; n += 1.; }
          }
          c.rgb = n > 0. ? sum / n : vec3(0.);
        }
        gl_FragColor = vec4(clamp(c.rgb, 0., 64.), 1.);
      }`,
  });
  return new ShaderPass(material, "inputBuffer");
}
