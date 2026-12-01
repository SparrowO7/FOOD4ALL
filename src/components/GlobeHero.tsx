'use client';
import {useEffect, useRef, useState} from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import './globe-hero.css';

const Globe = dynamic(() => import('./globe/RescueGlobe'), {ssr:false});

export default function GlobeHero() {
  const root = useRef<HTMLElement>(null);
  const [load, setLoad] = useState(false);
  useEffect(() => {
    const section = root.current;
    if (!section) return;
    // The headline and actions paint before the Three.js bundle is requested.
    let timer: ReturnType<typeof setTimeout>;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        timer = setTimeout(() => setLoad(true), 180);
        observer.disconnect();
      }
    });
    observer.observe(section);
    return () => {observer.disconnect(); clearTimeout(timer);};
  }, []);
  return <section ref={root} className="globe-hero bleed" aria-label="Food4All food rescue network">
    <div className="globe-art" aria-hidden="true">{load && <Globe/>}</div>
    <div className="globe-scrim"/>
    <div className="globe-content">
      <span className="globe-eyebrow">FROM CELEBRATIONS TO COMMUNITIES</span>
      <h1>GOOD FOOD.<br/><em>NO LOOSE<br className="globe-wide-break"/> ENDS.</em></h1>
      <p>A meal can travel further.<br/>Its story should travel with it.</p>
      <div className="globe-actions"><Link href="/auth/signup">Be part of the next journey <span aria-hidden="true">↗</span></Link><a href="#journey">See how it works <span aria-hidden="true">↓</span></a></div>
      <div className="globe-trust"><span>Vegetarian food</span><span>QR batch records</span><span>NGO-reported handovers</span></div>
    </div>
    <div className="globe-key" aria-label="Illustrative network legend"><span><i className="donor"/>Donor</span><b aria-hidden="true">→</b><span><i className="ngo"/>NGO</span><b aria-hidden="true">→</b><span><i className="people"/>People</span><small>Illustrative network · not live locations</small></div>
    <a className="globe-scroll" href="#journey">FOLLOW THE FOOD <span aria-hidden="true">↓</span></a>
  </section>;
}
