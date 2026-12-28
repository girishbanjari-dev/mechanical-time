"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { rig } from "@/lib/rig";
import { useExperience } from "@/lib/store";

const nudge = () => window.dispatchEvent(new Event("film:still"));

export function enterExplore() {
  useExperience.getState().set({ exploring: true });
}

/** The finished watch in the visitor's hands: drag to turn it, slide to open it. */
export function Explore() {
  const exploring = useExperience((s) => s.exploring);
  const reduced = useExperience((s) => s.reducedMotion);
  const set = useExperience((s) => s.set);
  const surface = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const goal = useRef({ yaw: 0, pitch: 0, apart: 0, zoom: 1 });

  useEffect(() => {
    if (!exploring) return;
    const x = rig.explore;
    const g = goal.current;
    // Open on the back, where the movement is.
    Object.assign(g, { yaw: Math.PI + 0.75, pitch: 0.05, apart: 0.55, zoom: 1.12 });
    x.yaw = 0;
    x.pitch = 0;
    x.apart = 0;
    if (slider.current) slider.current.value = "55";
    const opener = document.activeElement as HTMLElement | null;
    slider.current?.focus({ preventScroll: true });
    document.documentElement.style.overflow = "hidden";
    gsap.to(x, { on: 1, duration: reduced ? 0 : 1.4, ease: "power2.inOut", onUpdate: nudge });

    const follow = (_: number, dt: number) => {
      const k = reduced ? 1 : 1 - Math.exp(-dt / 140);
      const moving = Math.abs(g.yaw - x.yaw) + Math.abs(g.pitch - x.pitch) + Math.abs(g.apart - x.apart) + Math.abs(g.zoom - x.zoom) > 1e-4;
      if (!moving) return;
      x.yaw += (g.yaw - x.yaw) * k;
      x.pitch += (g.pitch - x.pitch) * k;
      x.apart += (g.apart - x.apart) * k;
      x.zoom += (g.zoom - x.zoom) * k;
      nudge();
    };
    gsap.ticker.add(follow);

    const el = surface.current!;
    let drag: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      g.yaw += (e.clientX - drag.x) * 0.006;
      g.pitch = Math.max(-1.1, Math.min(1.1, g.pitch + (e.clientY - drag.y) * 0.005));
      drag = { x: e.clientX, y: e.clientY };
    };
    const up = () => (drag = null);
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      g.zoom = Math.max(0.6, Math.min(1.5, g.zoom + e.deltaY * 0.0008));
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return set({ exploring: false });
      if (document.activeElement === slider.current) return;
      if (e.key === "ArrowLeft") g.yaw -= 0.2;
      if (e.key === "ArrowRight") g.yaw += 0.2;
      if (e.key === "ArrowUp") g.pitch = Math.max(-1.1, g.pitch - 0.15);
      if (e.key === "ArrowDown") g.pitch = Math.min(1.1, g.pitch + 0.15);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);

    return () => {
      gsap.ticker.remove(follow);
      gsap.killTweensOf(x);
      gsap.to(x, { on: 0, duration: reduced ? 0 : 1.1, ease: "power2.inOut", onUpdate: nudge });
      document.documentElement.style.overflow = "";
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
      opener?.focus({ preventScroll: true });
    };
  }, [exploring, reduced, set]);

  return (
    <div
      role="dialog"
      aria-modal={exploring}
      aria-label="Explore the movement"
      inert={!exploring}
      className={`fixed inset-0 z-40 transition-opacity duration-700 ${exploring ? "opacity-100" : "pointer-events-none opacity-0"}`}
    >
      <div ref={surface} className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing" />
      <button type="button" onClick={() => set({ exploring: false })} className="button-quiet absolute right-5 top-5 md:right-8 md:top-7">
        Close
      </button>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-4 bg-gradient-to-t from-black/70 to-transparent px-6 pb-8 pt-20 text-center">
        <p className="text-haze">Drag to turn the watch. Slide to take it apart.</p>
        <label className="pointer-events-auto flex w-full max-w-md items-center gap-4 text-[0.95rem] text-silver">
          <span>Closed</span>
          <input
            ref={slider}
            type="range"
            min={0}
            max={100}
            defaultValue={0}
            aria-label="How far apart the components are"
            onChange={(e) => (goal.current.apart = Number(e.target.value) / 100)}
            className="range flex-1"
          />
          <span>Apart</span>
        </label>
      </div>
    </div>
  );
}
