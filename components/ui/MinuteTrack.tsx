"use client";

import { useEffect, useRef } from "react";
import { CHAPTERS, TIMELINE_LENGTH, chapterStart, type ChapterId } from "@/lib/chapters";
import { rig } from "@/lib/rig";
import { useExperience } from "@/lib/store";
import { scrollToTime } from "@/components/experience/useScrollFilm";

const R = 31;

/**
 * Navigation drawn as a dial. The hand is the scroll position: one lap is the
 * whole film. Chapters sit where they fall on that lap.
 */
export function MinuteTrack() {
  const hand = useRef<SVGLineElement>(null);
  const chapter = useExperience((s) => s.chapter);
  const exploring = useExperience((s) => s.exploring);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      hand.current?.setAttribute("transform", `rotate(${(rig.t / TIMELINE_LENGTH) * 360})`);
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);

  const go = (id: ChapterId) => scrollToTime(id === "hero" ? 0 : id === "reveal" ? chapterStart.reveal + 1.2 : chapterStart[id] + 0.75);

  return (
    <nav
      aria-label="Chapters"
      className={`group fixed bottom-6 right-6 z-30 flex items-end gap-4 transition-opacity duration-500 max-md:hidden ${exploring ? "pointer-events-none opacity-0" : ""}`}
    >
      <ul className="nav-list mb-1 flex flex-col items-end gap-0.5 text-[0.86rem]">
        {CHAPTERS.map((c) => {
          const on = c.id === chapter;
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => go(c.id)}
                aria-current={on ? "step" : undefined}
                className={`rounded-sm px-2 py-0.5 transition-opacity duration-300 hover:text-silver ${
                  on ? (c.id === "hero" ? "text-champagne opacity-0 group-hover:opacity-100 group-focus-within:opacity-100" : "text-champagne") : "text-haze opacity-0 focus-visible:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100"
                }`}
              >
                {c.name}
              </button>
            </li>
          );
        })}
      </ul>
      <svg viewBox="-36 -36 72 72" className="h-[72px] w-[72px] shrink-0" aria-hidden>
        <circle r="35" fill="rgb(6 4 3 / .55)" />
        {Array.from({ length: 60 }, (_, i) => (
          <line key={i} y1={-R} y2={i % 5 ? -R + 2 : -R + 4} transform={`rotate(${i * 6})`} stroke="var(--color-silver)" strokeOpacity={i % 5 ? 0.35 : 0.7} strokeWidth="0.8" />
        ))}
        {CHAPTERS.map((c) => (
          <circle
            key={c.id}
            cy={-R + 8}
            r={c.id === chapter ? 1.9 : 1.1}
            transform={`rotate(${(chapterStart[c.id] / TIMELINE_LENGTH) * 360})`}
            fill="var(--color-champagne)"
          />
        ))}
        <line ref={hand} y1="6" y2={-R + 3} stroke="var(--color-champagne)" strokeWidth="1.2" />
        <circle r="1.8" fill="var(--color-champagne)" />
      </svg>
    </nav>
  );
}
