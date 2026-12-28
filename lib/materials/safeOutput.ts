import { ShaderChunk } from "three";

/**
 * Cap what any lit material may write to the HDR buffer.
 *
 * A near-mirror bevel can produce a highlight too large for a 16-bit float. It
 * is stored as infinity, the bloom blur turns that into NaN, and one bad pixel
 * then blacks out the whole frame. 48 is far above where film grading clips.
 */
const GUARD = /* glsl */ `
#include <opaque_fragment_base>
if (!(dot(gl_FragColor.rgb, vec3(1.)) >= 0.)) gl_FragColor.rgb = vec3(0.);
gl_FragColor.rgb = clamp(gl_FragColor.rgb, 0., 48.);
`;

const chunks = ShaderChunk as unknown as Record<string, string>;
if (!chunks.opaque_fragment_base) {
  chunks.opaque_fragment_base = chunks.opaque_fragment;
  chunks.opaque_fragment = GUARD;
}
