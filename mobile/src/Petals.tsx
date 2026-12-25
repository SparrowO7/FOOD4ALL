import { useEffect, useRef } from 'react';
import p0 from './assets/petal0.webp';
import p1 from './assets/petal1.webp';
import p2 from './assets/petal2.webp';
import p3 from './assets/petal3.webp';
import p4 from './assets/petal4.webp';
import p5 from './assets/petal5.webp';

const SPRITES = [p0, p1, p2, p3, p4, p5];
export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Petal = { x: number; y: number; size: number; fall: number; sway: number; phase: number; turn: number; spin: number; flip: number; art: number; near: boolean };

/** Marigold petals drifting down. Drawn on one canvas so it stays cheap on a phone. */
export function Petals({ count = 14, near = 3, speed = 1, held = false }: { count?: number; near?: number; speed?: number; held?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    const pen = el?.getContext('2d');
    if (!el || !pen || held || calm()) return;
    let frame = 0, last = 0, w = 0, h = 0, stopped = false;
    const sharp: CanvasImageSource[] = [], soft: HTMLCanvasElement[] = [];
    const between = (a: number, b: number) => a + Math.random() * (b - a);

    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = el.clientWidth; h = el.clientHeight;
      el.width = Math.round(w * dpr); el.height = Math.round(h * dpr);
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const drop = (isNear: boolean): Petal => ({
      x: between(0, w), y: between(-h * 1.05, -40), size: isNear ? between(58, 92) : between(11, 21),
      fall: (isNear ? between(80, 120) : between(26, 54)) * speed, sway: between(10, 34), phase: between(0, 6.3),
      turn: between(0, 6.3), spin: between(-0.9, 0.9), flip: between(0.8, 2), art: Math.floor(Math.random() * SPRITES.length), near: isNear,
    });

    const draw = (now: number) => {
      if (stopped) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      pen.clearRect(0, 0, w, h);
      for (const p of petals) {
        p.y += p.fall * dt; p.phase += dt * 1.1; p.turn += p.spin * dt;
        if (p.y > h + 60) Object.assign(p, drop(p.near), { y: -between(40, 160) });
        pen.save();
        pen.globalAlpha = p.near ? 0.5 : 0.95;
        pen.translate(p.x + Math.sin(p.phase) * p.sway, p.y);
        pen.rotate(p.turn);
        // Squashing one side as it turns reads as a petal flipping in the air.
        pen.scale(1, 0.3 + 0.7 * Math.abs(Math.cos(p.phase * p.flip)));
        pen.drawImage(p.near ? soft[p.art] : sharp[p.art], -p.size / 2, -p.size / 2, p.size, p.size);
        pen.restore();
      }
      frame = requestAnimationFrame(draw);
    };

    let petals: Petal[] = [];
    fit();
    window.addEventListener('resize', fit);
    void Promise.all(SPRITES.map(src => { const i = new Image(); i.src = src; return i.decode().then(() => i); })).then(images => {
      if (stopped) return;
      for (const image of images) {
        sharp.push(image);
        const c = document.createElement('canvas');
        c.width = c.height = 96;
        const g = c.getContext('2d')!;
        g.filter = 'blur(5px)';
        g.drawImage(image, 14, 14, 68, 68);
        soft.push(c);
      }
      petals = [...Array.from({ length: count }, () => drop(false)), ...Array.from({ length: near }, () => drop(true))];
      frame = requestAnimationFrame(now => { last = now; draw(now); });
    }).catch(() => {});
    return () => { stopped = true; cancelAnimationFrame(frame); window.removeEventListener('resize', fit); };
  }, [count, near, speed, held]);
  return <canvas ref={canvas} className="petals" aria-hidden="true" />;
}
