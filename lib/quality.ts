import type { Tier } from "./store";

export interface Quality {
  dpr: [number, number];
  shadowMap: number;
  reflection: number;
  dust: number;
  ao: boolean;
  dof: boolean;
  godraySamples: number;
  godrayScale: number;
  scrollBlur: boolean;
  multisampling: number;
  /** Light shafts, as a fraction of all of them. */
  shafts: number;
}

export const QUALITY: Record<Tier, Quality> = {
  // RTX 4050 class
  high: {
    dpr: [1, 1.75],
    shadowMap: 2048,
    reflection: 768,
    dust: 1500,
    ao: true,
    dof: true,
    godraySamples: 60,
    godrayScale: 0.5,
    scrollBlur: true,
    multisampling: 4,
    shafts: 1,
  },
  // Integrated graphics
  medium: {
    dpr: [0.85, 1.25],
    shadowMap: 1024,
    reflection: 384,
    dust: 700,
    ao: false,
    dof: true,
    godraySamples: 40,
    godrayScale: 0.4,
    scrollBlur: false,
    multisampling: 2,
    shafts: 1,
  },
  // Phones, or a last resort
  low: {
    dpr: [0.75, 1.25],
    shadowMap: 1024,
    reflection: 0,
    dust: 300,
    ao: false,
    dof: false,
    godraySamples: 28,
    godrayScale: 0.33,
    scrollBlur: false,
    multisampling: 0,
    shafts: 0.5,
  },
};

export const lowerTier = (t: Tier): Tier => (t === "high" ? "medium" : "low");

/** First guess only. The performance monitor corrects it from real frame times. */
export function detectTier(): Tier {
  const forced = new URLSearchParams(location.search).get("quality");
  if (forced === "high" || forced === "medium" || forced === "low") return forced;
  const coarse = matchMedia("(pointer: coarse)").matches;
  if (coarse && Math.min(innerWidth, innerHeight) < 620) return "low";
  let gpu = "";
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    gpu = String(gl?.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    // fall through to the default
  }
  if (/swiftshader|llvmpipe|basic render/i.test(gpu)) return "low";
  if (coarse || /intel|iris|uhd|mali|adreno|apple gpu/i.test(gpu)) return "medium";
  return "high";
}
