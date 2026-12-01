import { useEffect, useRef } from 'react';

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export default function LaunchIntro({ onComplete }: { onComplete: () => void }) {
  const complete = useRef(onComplete);
  complete.current = onComplete;
  const doneRef = useRef(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const ringARef = useRef<HTMLDivElement>(null);
  const ringBRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);
  const indiaRef = useRef<HTMLSpanElement>(null);

  function finish() {
    if (doneRef.current) return;
    doneRef.current = true;
    complete.current();
  }

  useEffect(() => {
    let raf = 0;
    let rafWait1 = 0;
    let rafWait2 = 0;
    let start = 0;
    const duration = 2050;

    function renderFrame(now: number) {
      if (doneRef.current) return;
      if (!start) start = now;
      const t = clamp01((now - start) / duration);

      const root = rootRef.current;
      const ringA = ringARef.current;
      const ringB = ringBRef.current;
      const mark = markRef.current;
      const word = wordRef.current;
      const india = indiaRef.current;

      if (mark) {
        let scale = 1;
        let rot = 0;
        let opacity = 1;
        if (t < 0.16) {
          const p = easeOutCubic(t / 0.16);
          scale = 0.08 + 1.64 * p;
          rot = -42 + 54 * p;
          opacity = p;
        } else if (t < 0.32) {
          const p = easeInOutCubic((t - 0.16) / 0.16);
          scale = 1.72 - 0.88 * p;
          rot = 12 - 16 * p;
        } else if (t < 0.48) {
          const p = easeInOutCubic((t - 0.32) / 0.16);
          scale = 0.84 + 0.16 * p;
          rot = -4 + 4 * p;
        } else if (t >= 0.84) {
          const p = easeInOutCubic((t - 0.84) / 0.16);
          scale = 1 + 0.25 * p;
          opacity = 1 - p;
        }
        mark.style.opacity = opacity.toFixed(3);
        mark.style.transform = `scale(${scale.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;
      }

      if (word) {
        let y = 0;
        let opacity = 1;
        let spacing = 0.22;
        if (t < 0.28) {
          opacity = 0;
          y = 18;
          spacing = 0.36;
        } else if (t < 0.54) {
          const p = easeOutCubic((t - 0.28) / 0.26);
          y = 18 * (1 - p);
          spacing = 0.36 - 0.14 * p;
          opacity = p;
        } else if (t >= 0.84) {
          const p = easeInOutCubic((t - 0.84) / 0.16);
          opacity = 1 - p;
        }
        word.style.opacity = opacity.toFixed(3);
        word.style.letterSpacing = `${spacing.toFixed(3)}em`;
        word.style.transform = `translateY(${y.toFixed(1)}px) translateX(${(spacing / 2).toFixed(3)}em)`;
      }

      if (india) {
        let y = 0;
        let opacity = 1;
        if (t < 0.42) {
          opacity = 0;
          y = 14;
        } else if (t < 0.64) {
          const p = easeOutCubic((t - 0.42) / 0.22);
          y = 14 * (1 - p);
          opacity = p;
        } else if (t >= 0.84) {
          const p = easeInOutCubic((t - 0.84) / 0.16);
          opacity = 1 - p;
        }
        india.style.opacity = opacity.toFixed(3);
        india.style.transform = `translateY(${y.toFixed(1)}px) translateX(0.19em)`;
      }

      if (ringA) {
        const p = easeOutCubic(Math.min(1, t / 0.85));
        ringA.style.transform = `scale(${(0.3 + 0.98 * p).toFixed(3)}) rotate(${(-25 + 43 * p).toFixed(1)}deg)`;
        ringA.style.opacity = (t < 0.32 ? (t / 0.32) * 0.72 : 0.72 * (1 - (t - 0.32) / 0.68)).toFixed(3);
      }

      if (ringB) {
        const p = easeOutCubic(Math.min(1, Math.max(0, t - 0.09) / 0.85));
        ringB.style.transform = `scale(${(0.32 + 1.02 * p).toFixed(3)}) rotate(${(18 - 30 * p).toFixed(1)}deg)`;
        ringB.style.opacity = (t < 0.38 ? (t / 0.38) * 0.35 : 0.35 * (1 - (t - 0.38) / 0.62)).toFixed(3);
      }

      if (root && t >= 0.84) {
        const p = easeInOutCubic((t - 0.84) / 0.16);
        root.style.opacity = (1 - p).toFixed(3);
        root.style.transform = `scale(${(1 + 0.12 * p).toFixed(3)})`;
      }

      if (t < 1) {
        raf = requestAnimationFrame(renderFrame);
      } else {
        finish();
      }
    }

    rafWait1 = requestAnimationFrame(() => {
      rafWait2 = requestAnimationFrame(() => {
        raf = requestAnimationFrame(renderFrame);
      });
    });

    const failsafe = window.setTimeout(finish, 2600);
    return () => {
      cancelAnimationFrame(rafWait1);
      cancelAnimationFrame(rafWait2);
      cancelAnimationFrame(raf);
      window.clearTimeout(failsafe);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="launch-intro"
      role="status"
      aria-label="Food4All India"
      onClick={finish}
    >
      <div ref={ringARef} className="launch-ring launch-ring-a" aria-hidden="true" />
      <div ref={ringBRef} className="launch-ring launch-ring-b" aria-hidden="true" />
      <div className="launch-brand">
        <span ref={markRef} className="launch-mark" aria-hidden="true" style={{ opacity: 0 }}>
          ✳
        </span>
        <span ref={wordRef} className="launch-wordmark" style={{ opacity: 0 }}>
          FOOD4ALL
        </span>
        <span ref={indiaRef} className="launch-india" style={{ opacity: 0 }}>
          INDIA
        </span>
      </div>
    </div>
  );
}
