"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { partObjects } from "@/components/watch/Watch";
import { rig } from "@/lib/rig";
import { useExperience } from "@/lib/store";
import { LABELS } from "./labels";

const nodes: (HTMLDivElement | null)[] = [];
const v = new THREE.Vector3();

/** Runs inside the canvas: pins each callout to its part, every frame. */
export function LabelProjector() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const opacity = useRef(LABELS.map(() => 0));

  useFrame((_, delta) => {
    const still = useExperience.getState().reducedMotion;
    LABELS.forEach((l, i) => {
      const el = nodes[i];
      const object = partObjects.get(l.part);
      if (!el || !object) return;
      const wanted = rig.t >= l.from && rig.t <= l.to && rig.explore.on < 0.01 ? 1 : 0;
      const o = opacity.current;
      o[i] = still ? wanted : o[i] + (wanted - o[i]) * Math.min(1, delta * 7);
      if (o[i] < 0.01) {
        if (el.style.visibility !== "hidden") el.style.visibility = "hidden";
        return;
      }
      // Anchor to the pivot, not the spinning part, so labels do not orbit.
      v.set(...l.at).add(object.position);
      object.parent!.localToWorld(v).project(camera);
      const x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height;
      el.style.visibility = "visible";
      el.style.opacity = String(o[i]);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    });
  });
  return null;
}

/** The HTML side of the callouts. */
export function PartLabels() {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden max-md:hidden" aria-hidden>
      {LABELS.map((l, i) => {
        const [dx, dy] = l.lead;
        const right = dx > 0;
        return (
          <div
            key={`${l.part}-${l.from}`}
            ref={(el) => {
              nodes[i] = el;
            }}
            className="absolute left-0 top-0"
            style={{ visibility: "hidden" }}
          >
            <svg className="absolute overflow-visible" width="1" height="1">
              <circle r="3.5" fill="none" stroke="var(--color-champagne)" strokeWidth="1" />
              <polyline
                points={`${dx * 0.05},${dy * 0.05} ${dx},${dy} ${dx + (right ? 26 : -26)},${dy}`}
                fill="none"
                stroke="var(--color-champagne)"
                strokeWidth="1"
              />
            </svg>
            <div
              className="label-plate absolute w-max max-w-[13.5rem] -translate-y-1/2"
              style={right ? { left: dx + 34, top: dy } : { right: -dx + 34, top: dy, textAlign: "right" }}
            >
              <p className="font-display text-[1.05rem] leading-tight text-silver">{l.title}</p>
              <p className="mt-0.5 text-[0.84rem] leading-snug text-haze">{l.note}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
