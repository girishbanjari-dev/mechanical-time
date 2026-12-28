import type { ReactNode } from "react";

interface BeatProps {
  /** Viewports of scrolling after the chapter starts at which this is centred. */
  at: number;
  side?: "left" | "right";
  children: ReactNode;
}

/** One block of copy, placed on the same scale the 3D timeline uses. */
export function Beat({ at, side = "left", children }: BeatProps) {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 flex h-[100svh] items-center px-6 max-md:items-end max-md:pb-[7svh] md:px-[7vw]"
      style={{ top: `${at * 100}vh` }}
    >
      <div className={`beat pointer-events-auto w-full max-w-[25rem] ${side === "right" ? "md:ml-auto md:mr-[4vw]" : ""}`}>{children}</div>
    </div>
  );
}
