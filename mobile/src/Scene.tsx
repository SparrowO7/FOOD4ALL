import { useEffect, useRef, useState, type CSSProperties } from 'react';
import portrait from './assets/last-port.webp';
import landscape from './assets/last-land.webp';
import turnPortrait from './assets/turn-port.mp4';
import turnLandscape from './assets/turn-land.mp4';
import { calm } from './Petals';

export const WIDE = '(orientation: landscape) and (min-width: 560px)';
/** How long the thali rests between two turns. */
const REST = 900;

function Plate({ className }: { className: string }) {
  return <picture><source media={WIDE} srcSet={landscape} /><img className={className} src={portrait} alt="" draggable={false} /></picture>;
}

/** The thali making one slow turn on its table, again and again. The film starts and ends on the picture under it. */
function Turn({ on, onShow }: { on: boolean; onShow: (on: boolean) => void }) {
  const film = useRef<HTMLVideoElement>(null);
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const shape = window.matchMedia(WIDE);
    const rotated = () => { onShow(false); setWide(shape.matches); };
    shape.addEventListener('change', rotated);
    return () => shape.removeEventListener('change', rotated);
  }, [onShow]);
  useEffect(() => {
    const video = film.current;
    if (!video) return;
    let rest = 0;
    const play = () => { if (!document.hidden) video.play().catch(() => undefined); };
    const again = () => { rest = window.setTimeout(() => { video.currentTime = 0; play(); }, REST); };
    const seen = () => { if (document.hidden) video.pause(); else if (!video.ended) play(); };
    video.addEventListener('ended', again);
    document.addEventListener('visibilitychange', seen);
    play();
    return () => { window.clearTimeout(rest); video.removeEventListener('ended', again); document.removeEventListener('visibilitychange', seen); };
  }, [wide]);
  return <video key={wide ? 'wide' : 'tall'} ref={film} className="scene-img scene-turn" data-on={on} src={wide ? turnLandscape : turnPortrait} muted playsInline preload="auto" onPlaying={() => onShow(true)} onError={() => onShow(false)} />;
}

export function Wordmark() {
  return <p className="wordmark" aria-label="Food4All">{[...'Food4All'].map((letter, i) => <span key={i} aria-hidden="true" style={{ '--i': i } as CSSProperties}>{letter}</span>)}</p>;
}

/** The laid thali under fairy lights. `still` keeps it on the intro's last frame so nothing jumps. */
export function Scene({ still = false }: { still?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const moves = !still && !calm();
  const turning = moves && shown;
  useEffect(() => {
    if (still || calm()) return;
    let frame = 0, x = 0, y = 0, toX = 0, toY = 0, restX: number | null = null, restY = 0;
    const limit = (v: number) => Math.max(-1, Math.min(1, v));
    const step = () => {
      x += (toX - x) * 0.07; y += (toY - y) * 0.07;
      box.current?.style.setProperty('--tx', x.toFixed(3));
      box.current?.style.setProperty('--ty', y.toFixed(3));
      frame = Math.abs(toX - x) + Math.abs(toY - y) > 0.004 ? requestAnimationFrame(step) : 0;
    };
    const aim = (ax: number, ay: number) => { toX = limit(ax); toY = limit(ay); if (!frame) frame = requestAnimationFrame(step); };
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      // However the phone is being held is the resting position.
      if (restX === null) { restX = e.gamma; restY = e.beta; }
      aim((e.gamma - restX) / 22, (e.beta - restY) / 22);
    };
    const point = (e: PointerEvent) => { if (e.pointerType === 'mouse') aim(e.clientX / window.innerWidth * 2 - 1, e.clientY / window.innerHeight * 2 - 1); };
    window.addEventListener('deviceorientation', tilt);
    window.addEventListener('pointermove', point);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('deviceorientation', tilt); window.removeEventListener('pointermove', point); };
  }, [still]);
  return <div className="scene" data-still={still} data-turning={turning} ref={box} aria-hidden="true">
    <div className="scene-breath">
      <Plate className="scene-img" />
      {moves && <Turn on={turning} onShow={setShown} />}
      {!still && !turning && <><Plate className="scene-img lights lights-a" /><Plate className="scene-img lights lights-b" /></>}
    </div>
  </div>;
}
