"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";
import { useScrollFilm } from "@/components/experience/useScrollFilm";
import { Explore } from "@/components/ui/Explore";
import { Loader } from "@/components/ui/Loader";
import { MinuteTrack } from "@/components/ui/MinuteTrack";
import { PartLabels } from "@/components/ui/PartLabels";
import { detectTier } from "@/lib/quality";
import { useExperience } from "@/lib/store";

// Three.js and the model load after the page's text is already readable.
const Experience = dynamic(() => import("@/components/experience/Experience"), { ssr: false });

/** Joins the scrolling page to the fixed 3D stage behind it. */
export function Film({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const exploring = useExperience((s) => s.exploring);
  const failed = useExperience((s) => s.failed);
  const set = useExperience((s) => s.set);
  useScrollFilm();

  useEffect(() => {
    document.querySelector("footer")?.toggleAttribute("inert", exploring);
  }, [exploring]);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => set({ reducedMotion: motion.matches });
    sync();
    motion.addEventListener("change", sync);
    const gl = document.createElement("canvas").getContext("webgl2");
    if (gl) set({ tier: detectTier() });
    else set({ failed: true });
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    // The dial is printed with the display face, so wait for it.
    document.fonts.load('40px "Tenor Sans"').finally(() => setMounted(true));
    return () => motion.removeEventListener("change", sync);
  }, [set]);

  return (
    <>
      <div id="stage" className="fixed inset-0 z-0 bg-black">
        {mounted && !failed && <Experience />}
      </div>
      <main id="film" className="relative z-10 overflow-x-clip" inert={exploring}>
        {children}
      </main>
      <PartLabels />
      <MinuteTrack />
      <Explore />
      <Loader />
    </>
  );
}
