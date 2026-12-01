import { Capacitor, registerPlugin } from '@capacitor/core';
import { useEffect, useRef, useState } from 'react';
import film from '../../public/videos/food-journey-60fps-mobile.mp4?url';
import poster from '../../public/videos/food-journey-poster-hq.jpg?url';
import './journey.css';

const native = registerPlugin<{
  measure(input: { distance: number; span: number }): Promise<{ value: number }>;
}>('FoodJourney');

export default function Journey({ onSignIn, deferVideo = false }: {
  onSignIn: () => void;
  deferVideo?: boolean;
}) {
  const section = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [staticPoster, setStaticPoster] = useState(false);
  useEffect(() => {
    if (deferVideo) return;
    const root = section.current;
    const media = video.current;
    if (!root || !media) return;
    let frame = 0, current = 0, target = 0, previousFrame = 0, lastSeek = 0, lastTime = -1;
    let disposed = false, pending = false, dirty = false;
    let useNative = Capacitor.isNativePlatform();
    const header = document.querySelector('.app-header');
    const fit = () => {
      if (header) root.style.setProperty('--mobile-journey-top', `${header.getBoundingClientRect().height}px`);
    };
    const sizing = new ResizeObserver(fit);
    if (header) sizing.observe(header);
    fit();
    const animate = (now: number) => {
      frame = 0;
      if (disposed || !Number.isFinite(media.duration) || media.seeking) return;
      const delta = Math.min(0.05, (now - (previousFrame || now - 16.67)) / 1000);
      previousFrame = now;
      const next = current + (target - current) * (1 - Math.exp(-delta / 0.12));
      current = Math.abs(target - next) < 0.001 ? target : next;
      const time = Math.round(current * Math.max(0, media.duration - 0.05) * 60) / 60;
      if (time !== lastTime && now - lastSeek >= 1000 / 60 && Math.abs(media.currentTime - time) > 1 / 120) {
        lastTime = time;
        lastSeek = now;
        media.currentTime = time;
      }
      if (current !== target && !media.seeking) schedule();
    };
    const schedule = () => { if (!frame && !disposed) frame = requestAnimationFrame(animate); };
    const measure = async () => {
      dirty = true;
      if (pending || disposed) return;
      pending = true;
      while (dirty && !disposed) {
        dirty = false;
        const stage = root.firstElementChild as HTMLElement;
        const span = Math.max(1, root.scrollHeight - stage.clientHeight);
        const topInset = header?.getBoundingClientRect().height ?? 0;
        const distance = Math.min(span, Math.max(0, topInset - root.getBoundingClientRect().top));
        if (useNative) {
          try { target = (await native.measure({ distance, span })).value; }
          catch { useNative = false; }
        }
        if (disposed) break;
        if (!useNative) target = Math.min(1, Math.max(0, distance / span));
        root.style.setProperty('--journey-progress', String(target));
        schedule();
      }
      pending = false;
    };
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    window.visualViewport?.addEventListener('resize', measure);
    sizing.observe(root);
    sizing.observe(root.firstElementChild as HTMLElement);
    media.addEventListener('loadeddata', measure);
    media.addEventListener('seeked', schedule);
    return () => {
      disposed = true;
      sizing.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
      window.visualViewport?.removeEventListener('resize', measure);
      media.removeEventListener('loadeddata', measure);
      media.removeEventListener('seeked', schedule);
    };
  }, [deferVideo]);
  return <section className="mobile-journey" data-static={staticPoster} ref={section}>
    <div className="mobile-journey-stage" style={{ backgroundImage: `url(${poster})` }}>
      {!staticPoster && !deferVideo && <video ref={video} src={film} poster={poster} preload="auto" muted playsInline
        data-ready={ready} aria-hidden="true" onLoadedData={() => setReady(true)} onError={() => setStaticPoster(true)} />}
      <div className="mobile-journey-copy">
        <h1>Food to <em>life.</em></h1>
        <p>When the celebration ends, a new story begins.</p>
        <button type="button" onClick={onSignIn}>Sign in <span aria-hidden="true">↗</span></button>
      </div>
      <div className="mobile-journey-status">
        {!staticPoster && <><span>{ready ? 'Scroll to follow the box ↓' : 'Getting the film ready…'}</span><div aria-hidden="true" /></>}
        <small>Illustrative film · Vegetarian food</small>
      </div>
    </div>
  </section>;
}
