'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import styles from './sliding-navigation.module.css';

type IconName = 'home' | 'food' | 'impact' | 'dashboard' | 'profile' | 'share' | 'login';

function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, React.ReactNode> = {
    home: <><path d="m3 10 9-7 9 7v10H3Z" /><path d="M9 20v-7h6v7" /></>,
    food: <><path d="M4 10h16l-2 10H6Z M8 10V8a4 4 0 0 1 8 0v2" /><path d="M9 14h6" /></>,
    impact: <><path d="M4 20V4 M4 20h16 M8 16v-4 M13 16V8 M18 16V4" /></>,
    dashboard: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2" /></>,
    share: <><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M12 7v10 M7 12h10" /></>,
    login: <><path d="M14 3h6v18h-6 M3 12h12 m-4-4 4 4-4 4" /></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

/** Local-only navigation experiment; the server Navbar excludes this from production. */
export default function SlidingNavigation({ signedIn, role }: { signedIn: boolean; role: string | null }) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [previewMotion, setPreviewMotion] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const links: { href: string; label: string; icon: IconName }[] = [
    { href: '/', label: 'Home', icon: 'home' },
    { href: '/donations', label: 'Find food', icon: 'food' },
    { href: '/impact', label: 'Our impact', icon: 'impact' },
    ...(signedIn ? [{ href: '/dashboard', label: role === 'admin' ? 'Admin dashboard' : 'My dashboard', icon: 'dashboard' as const }] : []),
    ...(role === 'admin' || role === 'donor' ? [{ href: '/donations/new', label: 'Share food', icon: 'share' as const }] : []),
    { href: signedIn ? '/profile' : '/auth/login', label: signedIn ? 'My profile' : 'Log in', icon: signedIn ? 'profile' : 'login' },
  ];
  // Longest route wins, so /donations/new doesn't highlight Find food too.
  const active = links.reduce((best, link, i) => (
    (pathname === link.href || (link.href !== '/' && pathname.startsWith(`${link.href}/`))) &&
    (best < 0 || link.href.length > links[best].href.length) ? i : best
  ), -1);

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(preference.matches);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); toggle.current?.focus(); }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  if (!mounted) return null;
  // Portal keeps the fixed rail independent of the existing sticky header's blur.
  return createPortal(
    <aside ref={panel} className={styles.rail} data-open={open} data-motion={previewMotion} aria-label="Quick navigation"
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <button ref={toggle} type="button" className={styles.toggle} onClick={() => setOpen(value => !value)}
        aria-label={open ? 'Collapse navigation' : 'Expand navigation'} aria-expanded={open} aria-controls="sliding-nav-links">
        <span className={styles.menuIcon} aria-hidden="true"><i /><i /><i /></span>
        <span className={styles.label}>Explore Food4All</span>
      </button>
      <div className={styles.contents} id="sliding-nav-links">
        <div className={styles.divider} />
        <nav aria-label="Quick links" className={styles.links}>
          {active >= 0 && <span className={styles.active} style={{ transform: `translateY(${active * 54}px)` }} aria-hidden="true" />}
          {links.map((link, index) => <Link key={link.href} href={link.href} prefetch={false}
            className={styles.link} aria-label={link.label} title={!open ? link.label : undefined}
            aria-current={index === active ? 'page' : undefined} style={{ '--item': index } as CSSProperties}
            onClick={() => { setOpen(false); toggle.current?.focus(); }}>
            <Icon name={link.icon} /><span className={styles.label}>{link.label}</span>
            <span className={styles.arrow} aria-hidden="true">↗</span>
          </Link>)}
        </nav>
        <div className={styles.divider} />
        <div className={styles.signature}><span aria-hidden="true">✳</span><span className={styles.label}>Every meal matters.</span></div>
        {reducedMotion && open && <label className={styles.motionChoice}><input type="checkbox" checked={previewMotion} onChange={event => setPreviewMotion(event.target.checked)} />Preview animation</label>}
      </div>
    </aside>, document.body,
  );
}
