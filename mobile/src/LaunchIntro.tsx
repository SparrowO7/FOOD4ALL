import { useEffect, useRef, useState } from 'react';
import portrait from './assets/intro-port.mp4';
import landscape from './assets/intro-land.mp4';
import firstPortrait from './assets/first-port.webp';
import firstLandscape from './assets/first-land.webp';
import { calm } from './Petals';
import { Scene, WIDE, Wordmark } from './Scene';

/** A thali fills up under the wedding lights, then hands over to the screen behind it. Tap to skip. */
export default function LaunchIntro({ onComplete }: { onComplete: () => void }) {
  const [phase, setPhase] = useState<'film' | 'still' | 'leaving'>(() => calm() ? 'still' : 'film');
  const [wide] = useState(() => window.matchMedia(WIDE).matches);
  const [playing, setPlaying] = useState(false);
  const film = useRef<HTMLVideoElement>(null);
  const done = useRef(onComplete);
  done.current = onComplete;

  useEffect(() => {
    if (phase !== 'film') {
      const timer = window.setTimeout(() => phase === 'still' ? setPhase('leaving') : done.current(), phase === 'still' ? 1500 : 450);
      return () => window.clearTimeout(timer);
    }
    film.current?.play().catch(() => setPhase(now => now === 'film' ? 'still' : now));
    // A device that cannot play the film must never be stuck on a dark screen.
    const stuck = window.setTimeout(() => { if (!film.current || film.current.currentTime < 0.05) setPhase('still'); }, 1400);
    const cap = window.setTimeout(() => setPhase('leaving'), 6500);
    return () => { window.clearTimeout(stuck); window.clearTimeout(cap); };
  }, [phase]);

  return <div className="opening" data-phase={phase} data-playing={playing} role="status" aria-label="Food4All is opening" onClick={() => setPhase('leaving')}>
    <Scene still />
    {phase !== 'still' && !calm() && <video ref={film} className="opening-film" src={wide ? landscape : portrait} poster={wide ? firstLandscape : firstPortrait}
      muted playsInline preload="auto" aria-hidden="true" onPlaying={() => setPlaying(true)} onEnded={() => setPhase('leaving')} onError={() => setPhase('still')} />}
    <Wordmark />
  </div>;
}
