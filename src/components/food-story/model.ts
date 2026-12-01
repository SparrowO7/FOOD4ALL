import { Vector3 } from 'three';

export type StoryState = { chapter: number; progress: number; pointer: [number, number]; active: boolean };
export const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const ease = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };
export function random(seed = 42) {
  return () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
}

// One shared anatomical surface for the point cloud and the faceted hands.
// The palm is concave; four separated fingers curl upward, with a distinct thumb.
export function handPoint(side: number, part: number, u: number, v: number): Vector3 {
  let x: number, y: number, z: number;
  if (part === 0) {
    const phi = u * Math.PI * 2, theta = v * Math.PI;
    x = .68 + Math.cos(phi) * Math.sin(theta) * .53;
    z = Math.cos(theta) * .55;
    y = -.70 + Math.sin(phi) * Math.sin(theta) * .19 + .22 * z * z;
  } else if (part < 5) {
    const finger = part - 1;
    const length = [.81, 1.02, .96, .74][finger];
    x = 1.12 + Math.sin(u * 1.45) * length;
    y = -.52 + (1 - Math.cos(u * 1.45)) * length + Math.sin(v * Math.PI * 2) * .085;
    z = (finger - 1.5) * .27 + Math.cos(v * Math.PI * 2) * .09;
  } else if (part === 5) {
    x = .30 + u * .56;
    y = -.64 + u * .52 + Math.sin(v * Math.PI * 2) * .12;
    z = .59 + Math.sin(u * 2.1) * .33 + Math.cos(v * Math.PI * 2) * .12;
  } else {
    x = .28 + u * .14 + Math.sin(v * Math.PI * 2) * .18;
    y = -.72 - u * .65;
    z = Math.cos(v * Math.PI * 2) * .32;
  }
  const p = new Vector3(side * (x - .35), y + .65, z);
  p.applyAxisAngle(new Vector3(0, 0, 1), side * .32);
  return p.add(new Vector3(side * .35, -.65, 0));
}

// A short opening breath makes the live particle transformation apparent even before scrolling.
export function heroMorph(progress: number, seconds: number) {
  return Math.max(ease(progress / .65), ease((seconds - 1) / 4) * .86);
}
