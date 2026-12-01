'use client';
import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { clamp, type StoryState } from './model';

/** Pin only the hero; release normal page flow after the complete story. */
export default function ScrollController({ state, layer, onActive }: {
 state: React.RefObject<StoryState>; layer: React.RefObject<HTMLDivElement | null>; onActive: (active: boolean) => void;
}) {
 useEffect(() => {
  gsap.registerPlugin(ScrollTrigger);
  const hero = document.querySelector<HTMLElement>('.nl-hero');
  const slot = document.querySelector<HTMLElement>('[data-food-scene="0"]');
  if (!hero || !slot) return;
  const lenis = matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches
   ? new Lenis({ duration: .65, smoothWheel: true, anchors: true }) : null;
  const tick = (time: number) => lenis?.raf(time * 1000);
  const motion = { progress: 0 };
  const captions = ['Scattered food. A second chance.', 'Care brings it together.', 'Donor → NGO → A plate of food.', 'One seed. A growing possibility.'];
  const position = () => {
   const rect = slot.getBoundingClientRect();
   const active = rect.bottom > 80 && rect.top < innerHeight && !document.hidden;
   state.current.active = active; onActive(active);
   if (layer.current) Object.assign(layer.current.style, { visibility: active ? 'visible' : 'hidden', left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${Math.max(150, rect.height - 90)}px` });
  };
  const update = () => {
   const t = motion.progress;
   state.current.chapter = t < .34 ? 0 : t < .65 ? 1 : 2;
   state.current.progress = t < .34 ? clamp(t / .34) : t < .65 ? clamp((t - .34) / .31) : clamp((t - .65) / .35);
   const index = t < .13 ? 0 : t < .34 ? 1 : t < .65 ? 2 : 3;
   const caption = slot.querySelector('[data-food-caption]');
   const chapter = slot.querySelector('[data-food-chapter]');
   const bar = slot.querySelector<HTMLElement>('[data-food-progress]');
   if (caption) caption.textContent = captions[index];
   if (chapter) chapter.textContent = `${String(index + 1).padStart(2, '0')} / THE JOURNEY OF A MEAL`;
   if (bar) bar.style.transform = `scaleX(${t})`;
   if (layer.current) { layer.current.dataset.chapter = String(state.current.chapter); layer.current.dataset.progress = t.toFixed(3); }
   position();
  };
  const tween = gsap.to(motion, { progress: 1, ease: 'none', onUpdate: update, scrollTrigger: {
   trigger: hero, start: () => `top ${document.querySelector('.food-nav')?.getBoundingClientRect().height || 80}px`,
   end: () => `+=${innerHeight * 3.2}`, pin: true, pinSpacing: true, scrub: .35, invalidateOnRefresh: true, onRefresh: position,
  } });
  lenis?.on('scroll', ScrollTrigger.update); if (lenis) gsap.ticker.add(tick);
  const pointer = (event: PointerEvent) => {
   const rect = slot.getBoundingClientRect();
   state.current.pointer = [(event.clientX - rect.left) / rect.width * 6 - 3, -((event.clientY - rect.top) / rect.height * 4.6 - 2.3)];
  };
  window.addEventListener('scroll', position, { passive: true });
  window.addEventListener('pointermove', pointer, { passive: true });
  document.addEventListener('visibilitychange', position);
  let disposed = false;
  document.fonts.ready.then(() => { if (!disposed) ScrollTrigger.refresh(); });
  update();
  return () => { disposed = true; tween.scrollTrigger?.kill(); tween.kill(); gsap.ticker.remove(tick); lenis?.destroy();
   window.removeEventListener('scroll', position); window.removeEventListener('pointermove', pointer); document.removeEventListener('visibilitychange', position);
  };
 }, [layer, state, onActive]);
 return null;
}
