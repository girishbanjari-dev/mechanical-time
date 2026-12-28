"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { useEffect } from "react";
import { TIMELINE_LENGTH, chapterAt } from "@/lib/chapters";
import { rig } from "@/lib/rig";
import { useExperience } from "@/lib/store";
import { STILLS, createTimeline } from "@/lib/timeline";

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

/** Connects the page's scroll position to the film. `#film` must hold every section but the footer. */
export function useScrollFilm() {
  const reduced = useExperience((s) => s.reducedMotion);
  const ready = useExperience((s) => s.ready);
  const set = useExperience((s) => s.set);

  useEffect(() => {
    if (!ready) return;
    const tl = createTimeline();
    // Seeking to the end and back records every tween's start value in order,
    // so jumping straight to any scroll position gives the same frame.
    tl.progress(1).progress(0);

    const publish = () => {
      rig.t = tl.time();
      const chapter = chapterAt(rig.t);
      if (chapter !== useExperience.getState().chapter) set({ chapter });
    };
    const instant = new URLSearchParams(location.search).has("still");
    let trigger: ScrollTrigger;
    let still = -1;

    if (reduced) {
      const canvas = document.querySelector<HTMLElement>("#stage")!;
      const show = (i: number, first: boolean) => {
        still = i;
        gsap.killTweensOf(canvas);
        const swap = () => {
          tl.time(STILLS[i]);
          publish();
          window.dispatchEvent(new Event("film:still"));
        };
        if (first) return swap();
        gsap.timeline().to(canvas, { opacity: 0, duration: 0.2 }).add(swap).to(canvas, { opacity: 1, duration: 0.35, delay: 0.08 });
      };
      const pick = (p: number, first = false) => {
        const t = p * TIMELINE_LENGTH;
        let best = 0;
        STILLS.forEach((s, i) => {
          if (Math.abs(s - t) < Math.abs(STILLS[best] - t)) best = i;
        });
        if (best !== still) show(best, first);
      };
      trigger = ScrollTrigger.create({ trigger: "#film", start: "top top", end: "bottom bottom", onUpdate: (s) => pick(s.progress) });
      pick(trigger.progress, true);
    } else {
      trigger = ScrollTrigger.create({
        animation: tl,
        trigger: "#film",
        start: "top top",
        end: "bottom bottom",
        // A short lag gives scrolling some mass, like turning a real crown.
        scrub: instant ? true : 0.9,
      });
      tl.eventCallback("onUpdate", publish);
      publish();
    }

    let last = tl.time();
    const tick = (_: number, dt: number) => {
      const v = ((tl.time() - last) / Math.max(dt, 1)) * 1000;
      last = tl.time();
      rig.velocity += (v - rig.velocity) * 0.2;
    };
    gsap.ticker.add(tick);
    if (instant) (window as unknown as { __film?: unknown }).__film = { tl, rig };

    return () => {
      gsap.ticker.remove(tick);
      trigger.kill();
      tl.kill();
    };
  }, [ready, reduced, set]);
}

/** Scroll to a moment of the film. */
export function scrollToTime(t: number) {
  const film = document.getElementById("film");
  if (!film) return;
  const y = film.offsetTop + t * window.innerHeight;
  const reduced = useExperience.getState().reducedMotion;
  gsap.to(window, { scrollTo: { y, autoKill: true }, duration: reduced ? 0 : 1.8, ease: "power2.inOut" });
}
