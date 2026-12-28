import type { PartName } from "@/components/watch/parts";
import { PART_NAMES } from "@/components/watch/parts";

/**
 * Everything the scroll timeline animates, as one plain mutable object.
 * GSAP writes it; the render loop reads it. React never re-renders for it.
 */
export interface PartState {
  /** 0 = suspended in space, 1 = in its place in the watch. */
  fit: number;
  /** 0 = in the hero's suspended layout, 1 = moved clear of the camera. */
  clear: number;
}

export const rig = {
  t: 0,
  /** Scroll speed, viewports per second, smoothed. */
  velocity: 0,

  camera: {
    /** Point looked at, in millimetres inside the watch. */
    fx: 0, fy: 0, fz: 0,
    dist: 15,
    az: 0,
    el: 0.06,
    roll: 0,
    fov: 30,
    /** Moves the subject across the frame, as a fraction of its size. */
    shiftX: 0, shiftY: 0,
    /** Depth of field strength and the depth that stays sharp, in units. */
    bokeh: 3, sharp: 4,
  },

  watch: { yaw: 0.95, pitch: 0.1, roll: 0, y: 0, drift: 1 },

  movement: {
    /** Seconds of running time driven by scroll. */
    time: 0,
    /** Seconds of running time added per real second. */
    rate: 0,
    free: 1,
    amplitude: 0,
    crownTurns: 0,
    crownPull: 0,
    rotor: 0,
    /** 0 = hands just fitted, 1 = set to the visitor's local time. */
    set: 0,
  },

  light: { sun: 1, key: 1, fill: 0.5, rim: 1, env: 0.6, envTurn: 0, shafts: 0.7 },
  hall: { reveal: 0, iris: 0.32, turn: 0 },

  parts: Object.fromEntries(PART_NAMES.map((n) => [n, { fit: 0, clear: 0 }])) as Record<PartName, PartState>,

  /** Written by the explore mode, not the timeline. */
  explore: { on: 0, yaw: 0, pitch: 0, apart: 0, zoom: 1 },
};

/** Values the render loop publishes for the interface. */
export const live = { reserveHours: 0, shownSeconds: 0, beats: 0, idle: 0 };
