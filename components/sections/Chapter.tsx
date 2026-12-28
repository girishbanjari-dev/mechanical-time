import type { ReactNode } from "react";
import { CHAPTERS, type ChapterId } from "@/lib/chapters";

/** A section whose height comes from the shared chapter list. */
export function Chapter({ id, label, children }: { id: ChapterId; label: string; children: ReactNode }) {
  const { length } = CHAPTERS.find((c) => c.id === id)!;
  return (
    <section id={id} aria-label={label} className="relative" style={{ height: `${length * 100}vh` }}>
      {children}
    </section>
  );
}
