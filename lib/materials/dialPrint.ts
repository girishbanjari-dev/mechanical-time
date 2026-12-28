import * as THREE from "three";
import { POS } from "../mechanics/layout";
import { WATCH_NAME } from "../brand";

/** Printed dial: tracks and lettering at 51 pixels per millimetre (40 mm square). */
export function dialPrint(size = 2048) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const mm = size / 40;
  g.fillStyle = "#33291f";
  g.fillRect(0, 0, size, size);
  g.translate(size / 2, size / 2);
  g.scale(mm, -mm);

  const ink = "#f0dcbb";
  g.strokeStyle = ink;
  g.fillStyle = ink;

  // Minute track: a tick for each minute, dots at the hours.
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    if (i % 5 === 0) {
      g.beginPath();
      g.arc(Math.sin(a) * 15, Math.cos(a) * 15, 0.16, 0, 7);
      g.fill();
      continue;
    }
    g.lineWidth = 0.075;
    g.beginPath();
    g.moveTo(Math.sin(a) * 14.7, Math.cos(a) * 14.7);
    g.lineTo(Math.sin(a) * 15.25, Math.cos(a) * 15.25);
    g.stroke();
  }

  const [sx, sy] = POS.fourth;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const long = i % 5 === 0;
    g.lineWidth = long ? 0.07 : 0.04;
    g.beginPath();
    g.moveTo(sx + Math.sin(a) * (long ? 2.72 : 2.95), sy + Math.cos(a) * (long ? 2.72 : 2.95));
    g.lineTo(sx + Math.sin(a) * 3.2, sy + Math.cos(a) * 3.2);
    g.stroke();
  }

  const text = (s: string, x: number, y: number, px: number, spacing: number) => {
    g.save();
    g.translate(x, y);
    g.scale(1, -1);
    g.font = `${px}px "Tenor Sans", Optima, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.letterSpacing = `${spacing}px`;
    g.fillText(s, spacing / 2, 0);
    g.restore();
  };
  // Canvas text at sub-pixel sizes is unreliable, so draw it scaled up.
  g.save();
  g.scale(0.01, 0.01);
  text(WATCH_NAME, 0, 600, 150, 14);
  text("AUTOMATIC", 0, 480, 52, 16);
  g.restore();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  // Dial UVs come from a GLB (v down); the canvas is drawn with y up.
  t.flipY = true;
  return t;
}
