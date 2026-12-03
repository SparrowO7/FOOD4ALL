import { useEffect, useRef, useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Icon } from './Icon';

type Theme = 'light' | 'dark';

const nativeTheme = registerPlugin<{ apply(options: { dark: boolean }): Promise<void> }>('FoodTheme');

function initialTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function applyThemeMetadata(theme: Theme) {
  const dark = theme === 'dark';
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', dark ? '#101214' : '#f6f7f9');
  try {
    localStorage.setItem('food4all-theme', theme);
  } catch {
    /* Use current theme for this session. */
  }
  if (Capacitor.isNativePlatform()) {
    void nativeTheme.apply({ dark }).catch(() => {});
  }
}

/**
 * Computes organic Venom symbiote tendril contour points around (ox, oy) in px,
 * ordered counter-clockwise so a clockwise outer box forms a reliable cutout hole.
 */
function sampleVenomContour(
  t: number,
  ox: number,
  oy: number,
  maxR: number,
  seed: number,
): [number, number][] {
  const ease = 1 - Math.pow(1 - t, 2.2);
  const baseR = Math.max(4, ease * maxR);
  const tendrilAmp = Math.sin(Math.PI * Math.min(1, t * 1.04)) * (0.28 + 0.14 * (1 - t));
  const count = 72;
  const pts: [number, number][] = [];

  for (let i = count; i >= 1; i--) {
    const theta = (i / count) * Math.PI * 2;
    const n1 = Math.sin(theta * 7 + seed + t * 2.4);
    const n2 = Math.cos(theta * 13 - seed * 1.4 - t * 3.1) * 0.58;
    const n3 = Math.sin(theta * 21 + seed * 0.7) * 0.3;
    const finger = Math.max(0, Math.sin(theta * 5 + seed * 0.6)) * 0.36;
    const r = Math.max(4, baseR * (1 + tendrilAmp * (n1 + n2 + n3 + finger)));
    pts.push([ox + Math.cos(theta) * r, oy + Math.sin(theta) * r]);
  }
  return pts;
}

function drawSymbioteInk(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  t: number,
  ox: number,
  oy: number,
  w: number,
  h: number,
  maxR: number,
  seed: number,
  toDark: boolean,
) {
  ctx.clearRect(0, 0, w, h);
  if (t <= 0.01 || t >= 0.99) return;

  const ease = 1 - Math.pow(1 - t, 2.2);
  const baseR = ease * maxR;
  const edgeFade = t > 0.8 ? 1 - (t - 0.8) / 0.2 : 1;

  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const mx = (curr[0] + next[0]) / 2;
    const my = (curr[1] + next[1]) / 2;
    if (i === 0) {
      const prev = pts[pts.length - 1];
      ctx.moveTo((prev[0] + curr[0]) / 2, (prev[1] + curr[1]) / 2);
    }
    ctx.quadraticCurveTo(curr[0], curr[1], mx, my);
  }
  ctx.closePath();

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.92 * edgeFade;
  ctx.strokeStyle = toDark ? '#07110D' : '#163326';
  ctx.lineWidth = 16 * edgeFade;
  ctx.stroke();

  // One mid-tone pass between the black body and the bright line, so the edge
  // reads as thick ink rather than a drawn outline.
  ctx.globalAlpha = 0.55 * edgeFade;
  ctx.strokeStyle = toDark ? '#102a1c' : '#1f4631';
  ctx.lineWidth = 7 * edgeFade;
  ctx.stroke();

  ctx.globalAlpha = 0.85 * edgeFade;
  ctx.strokeStyle = '#C5F46E';
  ctx.lineWidth = 3.2 * edgeFade;
  ctx.stroke();

  if (t > 0.06 && t < 0.9) {
    const dropFade = Math.sin(Math.PI * Math.min(1, t / 0.9));
    const canEllipse = typeof ctx.ellipse === 'function';
    for (let k = 0; k < 10; k++) {
      const angle = (k / 10) * Math.PI * 2 + seed * 0.75;
      const dist = baseR * (1.08 + 0.16 * Math.abs(Math.sin(k * 2.2 + t * 4.2)));
      const dx = ox + Math.cos(angle) * dist;
      const dy = oy + Math.sin(angle) * dist;
      const radius = (5 + (k % 3) * 2.5) * dropFade;

      ctx.beginPath();
      // Stretched along its own direction of travel: a flung drop, not a dot.
      if (canEllipse) ctx.ellipse(dx, dy, radius * 1.3, radius * 0.82, angle, 0, Math.PI * 2);
      else ctx.arc(dx, dy, radius, 0, Math.PI * 2);
      ctx.fillStyle = toDark ? '#07110D' : '#163326';
      ctx.globalAlpha = 0.9 * dropFade;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(dx, dy, Math.max(1.5, radius * 0.45), 0, Math.PI * 2);
      ctx.fillStyle = '#C5F46E';
      ctx.globalAlpha = 0.72 * dropFade;
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Older Android WebViews reject a fill-rule inside polygon(), so we check. */
function supportsEvenOddClip(): boolean {
  try {
    return (
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      (CSS.supports('clip-path', 'polygon(evenodd, 0px 0px, 1px 0px, 1px 1px)') ||
        CSS.supports('-webkit-clip-path', 'polygon(evenodd, 0px 0px, 1px 0px, 1px 1px)'))
    );
  } catch {
    return false;
  }
}

export function ThemeControl() {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const dark = theme === 'dark';
  const animating = useRef(false);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    applyThemeMetadata(theme);
  }, [theme]);

  function handleToggle() {
    if (animating.current) return;
    const nextTheme: Theme = dark ? 'light' : 'dark';
    const root = document.getElementById('root');
    const btn = btnRef.current;

    if (!root || !btn) {
      setTheme(nextTheme);
      return;
    }

    animating.current = true;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const scrollY = window.scrollY;
    const rect = btn.getBoundingClientRect();
    const ox = rect.left + rect.width / 2;
    const oy = rect.top + rect.height / 2;
    const maxR = Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy)) * 1.32;

    const overlay = document.createElement('div');
    overlay.className = 'venom-overlay';
    overlay.dataset.theme = theme;
    overlay.setAttribute('aria-hidden', 'true');

    const clone = root.cloneNode(true) as HTMLElement;
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    const clonedMain = clone.querySelector('main');
    if (clonedMain) {
      (clonedMain as HTMLElement).style.marginTop = `${-scrollY}px`;
    }
    overlay.appendChild(clone);

    const canvas = document.createElement('canvas');
    canvas.className = 'venom-edge-canvas';
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);

    document.body.appendChild(overlay);
    document.body.appendChild(canvas);

    applyThemeMetadata(nextTheme);
    setTheme(nextTheme);

    const seed = Math.random() * Math.PI * 2;
    const useClip = supportsEvenOddClip();
    // Dev only: ?inkslow plays the spread in slow motion so it can be judged.
    const slowMo =
      import.meta.env.DEV && new URLSearchParams(window.location.search).has('inkslow');
    const duration = slowMo ? 3400 : 740;
    const start = performance.now();
    const toDark = nextTheme === 'dark';
    let rafId = 0;
    let cleaned = false;

    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(failsafe);
      overlay.remove();
      canvas.remove();
      animating.current = false;
    };

    const failsafe = window.setTimeout(cleanup, duration + 260);

    const style = overlay.style as CSSStyleDeclaration & Record<string, string>;

    function step(now: number) {
      if (cleaned) return;
      try {
        const t = Math.max(0, Math.min(1, (now - start) / duration));
        const pts = sampleVenomContour(t, ox, oy, maxR, seed);

        if (useClip) {
          const holeCoordStr = pts
            .map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`)
            .join(', ');
          const first = `${pts[0][0].toFixed(1)}px ${pts[0][1].toFixed(1)}px`;
          const clipStr = `polygon(evenodd, 0px 0px, ${w}px 0px, ${w}px ${h}px, 0px ${h}px, 0px 0px, ${holeCoordStr}, ${first}, 0px 0px)`;
          style.clipPath = clipStr;
          style.webkitClipPath = clipStr;
        } else {
          // No fill-rule support on this WebView: open the hole with a mask
          // instead. The ink drawn on the canvas still carries the shape.
          const ease = 1 - Math.pow(1 - t, 2.2);
          const r = Math.max(2, ease * maxR);
          const maskStr = `radial-gradient(circle at ${ox.toFixed(1)}px ${oy.toFixed(1)}px, rgba(0,0,0,0) ${r.toFixed(1)}px, rgba(0,0,0,1) ${(r + 1.5).toFixed(1)}px)`;
          style.maskImage = maskStr;
          style.webkitMaskImage = maskStr;
        }

        if (ctx) {
          drawSymbioteInk(ctx, pts, t, ox, oy, w, h, maxR, seed, toDark);
        }

        if (t < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          cleanup();
        }
      } catch {
        cleanup();
      }
    }

    rafId = requestAnimationFrame(() => {
      if (!cleaned) rafId = requestAnimationFrame(step);
    });
  }

  return (
    <button
      ref={btnRef}
      type="button"
      className="theme-control"
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={dark}
      onClick={handleToggle}
    >
      <span className="theme-icon" key={theme}>
        <Icon name={dark ? 'sun' : 'moon'} />
      </span>
    </button>
  );
}
