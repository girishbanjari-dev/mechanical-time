"use client";

import { useEffect, useRef } from "react";
import { POWER_RESERVE_HOURS } from "@/lib/mechanics/spring";
import { live } from "@/lib/rig";

/** Reads the simulated mainspring. Nothing here is scripted. */
export function PowerReserve() {
  const hand = useRef<SVGLineElement>(null);
  const arc = useRef<SVGPathElement>(null);
  const text = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const k = Math.min(1, live.reserveHours / POWER_RESERVE_HOURS);
      hand.current?.setAttribute("transform", `rotate(${-60 + 120 * k})`);
      if (arc.current) arc.current.style.strokeDashoffset = String(1 - k);
      if (text.current) text.current.textContent = `${Math.round(live.reserveHours)}`;
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);

  const p = (deg: number, r: number) => `${Math.sin((deg * Math.PI) / 180) * r} ${-Math.cos((deg * Math.PI) / 180) * r}`;
  const d = `M ${p(-60, 44)} A 44 44 0 0 1 ${p(60, 44)}`;
  return (
    <figure className="mt-7 flex items-end gap-5">
      <svg viewBox="-48 -50 96 56" className="w-32" aria-hidden>
        <path d={d} fill="none" stroke="var(--color-silver)" strokeOpacity="0.25" strokeWidth="1.5" />
        <path ref={arc} d={d} pathLength={1} fill="none" stroke="var(--color-champagne)" strokeWidth="2.5" strokeDasharray="1" />
        <line ref={hand} y1="0" y2="-38" stroke="var(--color-silver)" strokeWidth="1.4" />
        <circle r="2.4" fill="var(--color-silver)" />
      </svg>
      <figcaption className="text-[0.95rem] leading-snug text-haze">
        <span ref={text} className="font-display text-3xl tabular-nums text-silver">0</span> hours
        <br />
        stored in the spring
      </figcaption>
    </figure>
  );
}
