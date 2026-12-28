"use client";

import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { watchMatrix } from "@/components/watch/Watch";
import { rig } from "@/lib/rig";

/** Where the lens is focused, in world space. Depth of field reads this. */
export const focusPoint = new THREE.Vector3();

/** Orbits a point on the watch. All framing comes from rig.camera. */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);

  useFrame(() => {
    const c = rig.camera;
    const x = rig.explore;
    const aspect = size.width / size.height;
    // Narrow screens step back so the composition still fits across.
    const narrow = Math.min(1, aspect / 1.55);
    const portrait = aspect < 0.95;
    const dist = (c.dist / (portrait ? Math.max(0.52, narrow) : Math.max(0.6, narrow))) * (1 + (x.zoom - 1) * x.on);

    const focus = 1 - x.on;
    focusPoint.set(c.fx * focus, c.fy * focus, c.fz * focus).applyMatrix4(watchMatrix);
    camera.position.set(
      focusPoint.x + dist * Math.cos(c.el) * Math.sin(c.az),
      Math.max(-2.7, focusPoint.y + dist * Math.sin(c.el)),
      focusPoint.z + dist * Math.cos(c.el) * Math.cos(c.az),
    );
    camera.up.set(Math.sin(c.roll), Math.cos(c.roll), 0);
    camera.lookAt(focusPoint);
    camera.fov = c.fov;

    // Slide the picture, not the camera, to make room for text. On portrait
    // screens the text sits below the watch instead of beside it.
    const sx = portrait ? 0 : c.shiftX * focus;
    const sy = portrait ? 0.13 * focus : c.shiftY * focus;
    camera.setViewOffset(size.width, size.height, -sx * size.width, sy * size.height, size.width, size.height);
    camera.updateMatrixWorld();
  }, -2);

  return null;
}
