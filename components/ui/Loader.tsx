"use client";

import { useProgress } from "@react-three/drei";
import { useExperience } from "@/lib/store";

export function Loader() {
  const ready = useExperience((s) => s.painted);
  const failed = useExperience((s) => s.failed);
  const { progress } = useProgress();
  if (failed)
    return (
      <p role="status" className="fixed inset-x-0 top-0 z-50 bg-black/80 px-6 py-3 text-center text-silver">
        The 3D view stopped. Reload the page to bring it back; everything below can still be read.
      </p>
    );
  return (
    <div
      role="status"
      aria-label={ready ? "Loaded" : "Loading the watch"}
      className={`pointer-events-none fixed inset-0 z-50 grid place-items-center bg-black transition-opacity duration-[1600ms] ${ready ? "opacity-0" : ""}`}
    >
      <svg viewBox="-50 -50 100 100" className="w-24" aria-hidden>
        {Array.from({ length: 60 }, (_, i) => (
          <line
            key={i}
            y1={-44}
            y2={i % 5 ? -40 : -36}
            transform={`rotate(${i * 6})`}
            stroke="var(--color-champagne)"
            strokeOpacity={i / 60 <= progress / 100 ? 1 : 0.18}
            strokeWidth="1.2"
          />
        ))}
      </svg>
    </div>
  );
}
