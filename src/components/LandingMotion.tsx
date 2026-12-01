'use client';

import { useEffect } from 'react';
import './landing-fx.css';

/** Splits an element's text nodes into masked word spans (keeps <em>/<br> intact). */
function splitWords(el: HTMLElement): HTMLElement[] {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  let n: Node | null;
  while ((n = walker.nextNode())) texts.push(n as Text);
  const words: HTMLElement[] = [];
  texts.forEach((t) => {
    const frag = document.createDocumentFragment();
    (t.textContent ?? '').split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) {
        frag.appendChild(document.createTextNode(part));
        return;
      }
      const outer = document.createElement('span');
      outer.className = 'fx-w';
      const inner = document.createElement('span');
      inner.className = 'fx-wi';
      inner.textContent = part;
      outer.appendChild(inner);
      frag.appendChild(outer);
      words.push(inner);
    });
    t.replaceWith(frag);
  });
  return words;
}

export default function LandingMotion() {
  useEffect(() => {
    const nodes = [...document.querySelectorAll<HTMLElement>('[data-reveal]')];
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      nodes.forEach((n) => n.classList.add('revealed'));
      return;
    }

    let alive = true;
    const cleanups: (() => void)[] = [];

    // Fallback: if the libs fail to load, the plain observer still reveals everything.
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            io.unobserve(entry.target);
          }
        }),
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    nodes.forEach((n) => io.observe(n));
    cleanups.push(() => io.disconnect());

    (async () => {
      try {
        const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
          import('gsap'),
          import('gsap/ScrollTrigger'),
          import('lenis'),
        ]);
        if (!alive) return;
        gsap.registerPlugin(ScrollTrigger);
        document.documentElement.classList.add('fx-on');
        cleanups.push(() => document.documentElement.classList.remove('fx-on'));

        // Smooth scroll (native scroll stays, so the globe's scrollY logic keeps working)
        const lenis = new Lenis({ lerp: 0.11, anchors: true });
        const raf = (time: number) => lenis.raf(time * 1000);
        gsap.ticker.add(raf);
        gsap.ticker.lagSmoothing(0);
        lenis.on('scroll', ScrollTrigger.update);
        cleanups.push(() => {
          gsap.ticker.remove(raf);
          lenis.destroy();
        });

        const triggers: ScrollTrigger[] = [];
        const tweens: gsap.core.Tween[] = [];
        cleanups.push(() => {
          triggers.forEach((t) => t.kill());
          tweens.forEach((t) => t.kill());
        });

        // Scroll progress bar
        const bar = document.createElement('div');
        bar.className = 'fx-progress';
        document.body.appendChild(bar);
        triggers.push(
          ScrollTrigger.create({
            start: 0,
            end: 'max',
            onUpdate: (self) => {
              bar.style.transform = `scaleX(${self.progress})`;
            },
          })
        );
        cleanups.push(() => bar.remove());

        // Big headings: masked word-by-word rise
        document.querySelectorAll<HTMLElement>('.new-landing h2').forEach((h) => {
          const words = splitWords(h);
          if (!words.length) return;
          gsap.set(words, { yPercent: 115 });
          tweens.push(
            gsap.to(words, {
              yPercent: 0,
              duration: 0.9,
              ease: 'power4.out',
              stagger: 0.06,
              scrollTrigger: { trigger: h, start: 'top 86%', once: true },
            })
          );
        });

        // Step photos: slow scrub parallax inside their frames
        document.querySelectorAll<HTMLElement>('.nl-step-photo img').forEach((img) => {
          tweens.push(
            gsap.fromTo(
              img,
              { yPercent: -7, scale: 1.16 },
              {
                yPercent: 7,
                scale: 1.16,
                ease: 'none',
                scrollTrigger: {
                  trigger: img.closest('.nl-step') ?? img,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: true,
                },
              }
            )
          );
        });

        // Story stack chips drift at different speeds
        ['.nl-stack-1', '.nl-stack-2', '.nl-stack-3'].forEach((sel, i) => {
          const el = document.querySelector<HTMLElement>(sel);
          if (!el) return;
          tweens.push(
            gsap.to(el, {
              y: (i - 1) * 34 - 18,
              ease: 'none',
              scrollTrigger: {
                trigger: '.nl-story',
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            })
          );
        });

        // Closing star spins with the scroll
        const star = document.querySelector<HTMLElement>('.nl-close-star');
        if (star) {
          tweens.push(
            gsap.to(star, {
              rotate: 360,
              ease: 'none',
              scrollTrigger: {
                trigger: '.nl-close',
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1,
              },
            })
          );
        }

        ScrollTrigger.refresh();
      } catch {
        // libs failed to load — the IntersectionObserver fallback above still runs
      }
    })();

    return () => {
      alive = false;
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return null;
}
