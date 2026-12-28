import { create } from "zustand";
import type { ChapterId } from "./chapters";

export type Tier = "high" | "medium" | "low";

interface ExperienceState {
  tier: Tier;
  /** Model loaded, timeline can be built. */
  ready: boolean;
  /** First real frames are on screen, so the loader can lift. */
  painted: boolean;
  failed: boolean;
  reducedMotion: boolean;
  chapter: ChapterId;
  exploring: boolean;
  set: (s: Partial<Omit<ExperienceState, "set">>) => void;
}

/** Slow-changing state only. Anything that moves every frame lives in rig.ts. */
export const useExperience = create<ExperienceState>((set) => ({
  tier: "high",
  ready: false,
  painted: false,
  failed: false,
  reducedMotion: false,
  chapter: "hero",
  exploring: false,
  set,
}));
