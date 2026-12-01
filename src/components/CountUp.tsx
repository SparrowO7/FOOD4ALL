'use client';
import {useEffect, useRef} from 'react';

/** Server HTML always contains the true total; motion only decorates it. */
export default function CountUp({value}: {value: number}) {
  const ref = useRef<HTMLSpanElement>(null);
  const total = Number.isFinite(Number(value)) ? Number(value) : 0;
  useEffect(() => {
    const node = ref.current;
    if (!node || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / 1100);
        node.textContent = Math.round(total * (1 - (1-t)**3)).toLocaleString('en-IN');
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      node.textContent = '0'; frame = requestAnimationFrame(tick);
    }, {threshold: .3});
    observer.observe(node);
    return () => {observer.disconnect(); cancelAnimationFrame(frame);};
  }, [total]);
  return <><span ref={ref} aria-hidden="true">{total.toLocaleString('en-IN')}</span><span className="sr-only">{total.toLocaleString('en-IN')}</span></>;
}
