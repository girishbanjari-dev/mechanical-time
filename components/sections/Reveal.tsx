"use client";

import { enterExplore } from "@/components/ui/Explore";
import { useExperience } from "@/lib/store";
import { Beat } from "./Beat";
import { Chapter } from "./Chapter";

export function Reveal() {
  const exploring = useExperience((s) => s.exploring);
  return (
    <Chapter id="reveal" label="The finished watch">
      <Beat at={0.75}>
        <h2>Now the side you see</h2>
        <p>The dial covers all of it. A few small wheels underneath slow the minute hand twelve times over to drive the hour hand.</p>
      </Beat>
      <Beat at={2.25}>
        <h2>Pull the crown, set the time</h2>
        <p>The hands go on, and the crown turns them to the real time where you are. Check it against your own clock.</p>
      </Beat>
      <div className="absolute inset-x-0 bottom-0 h-[100svh]">
        <div
          className={`beat final-copy flex h-full flex-col items-center justify-end px-6 pb-[8svh] text-center transition-opacity duration-700 ${exploring ? "opacity-0" : ""}`}
        >
          <h2 className="font-display !text-[clamp(2rem,5.6vw,5.4rem)] !leading-none text-silver">EVERY SECOND HAS A STORY.</h2>
          <button type="button" onClick={enterExplore} className="button-gold mt-8">
            EXPLORE THE MOVEMENT
          </button>
        </div>
      </div>
    </Chapter>
  );
}
