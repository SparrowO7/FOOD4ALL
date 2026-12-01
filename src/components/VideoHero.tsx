'use client';
import {useEffect, useRef, useState} from 'react';
import FoodPassport from './FoodPassport';
import Link from 'next/link';
import Lenis from 'lenis';
import './video-hero.css';

/** Native sticky positioning leaves scrolling and keyboard navigation intact. */
export default function VideoHero(){
 const root=useRef<HTMLElement>(null), video=useRef<HTMLVideoElement>(null);
 const [progress,setProgress]=useState(0),[still,setStill]=useState(false);
 useEffect(()=>{
  const section=root.current, media=video.current;
  if(!section||!media)return;
  // Keep the sticky film below both rows of the mobile navigation.
  const navigation=document.querySelector<HTMLElement>('.food-nav');
  const measure=()=>section.style.setProperty('--film-nav',`${navigation?.getBoundingClientRect().height ?? 0}px`);
  const navObserver=new ResizeObserver(measure);
  if(navigation)navObserver.observe(navigation);
  measure();
  // Explicitly requested scroll-controlled film; never autoplay or change OS settings.
  let frame=0, target=0, displayed=0, last=0, lastSeek=0;
  const lenis=matchMedia('(pointer:fine)').matches ? new Lenis({lerp:.085,smoothWheel:true,anchors:true}) : null;
  let scrollFrame=0;
  const scrollTick=(now:number)=>{lenis?.raf(now);scrollFrame=requestAnimationFrame(scrollTick);};
  if(lenis)scrollFrame=requestAnimationFrame(scrollTick);
  // Time-based damping avoids fixed jumps; only one decoder seek is in flight.
  const seek=(now:number)=>{
   frame=0;
   if(document.hidden||media.readyState<2||!Number.isFinite(media.duration))return;
   const dt=Math.min(.05,Math.max(.001,(now-(last||now-16))/1000));last=now;
   displayed+=(target-displayed)*(1-Math.exp(-dt/.16));
   if(Math.abs(displayed-target)<.0003)displayed=target;
   const time=displayed*Math.max(0,media.duration-.04);
   // The interpolated source has 60 distinct frames per second. Wait for the
   // decoder before seeking again, and avoid seeking twice to the same frame.
   const frameTime=Math.round(time*60)/60;
   if(!media.seeking&&now-lastSeek>=1000/60&&Math.abs(media.currentTime-frameTime)>1/120){lastSeek=now;media.currentTime=frameTime;}
   if(Math.abs(target-displayed)>.0001||Math.abs(media.currentTime-frameTime)>1/120)frame=requestAnimationFrame(seek);
  };
  const decoded=()=>{setProgress(media.currentTime/Math.max(.01,media.duration-.04));if(!frame)frame=requestAnimationFrame(seek);};
  const update=()=>{const rect=section.getBoundingClientRect();const nav=navigation?.getBoundingClientRect().height ?? 0;const stage=section.querySelector<HTMLElement>('.film-stage');const span=matchMedia('(max-width:900px)').matches?section.offsetHeight-innerHeight+nav:section.offsetHeight-(stage?.offsetHeight ?? innerHeight);target=Math.min(1,Math.max(0,(nav-rect.top)/Math.max(1,span)));if(!frame){last=0;frame=requestAnimationFrame(seek);}};
  const ready=()=>{setStill(false);update();};
  const failed=()=>setStill(true);
  media.addEventListener('loadedmetadata',ready);media.addEventListener('loadeddata',ready);media.addEventListener('canplay',ready);media.addEventListener('seeked',decoded);media.addEventListener('error',failed);
  window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);document.addEventListener('visibilitychange',update);
  if(media.readyState>=1)ready();
  return()=>{navObserver.disconnect();cancelAnimationFrame(frame);cancelAnimationFrame(scrollFrame);lenis?.destroy();media.removeEventListener('loadedmetadata',ready);media.removeEventListener('loadeddata',ready);media.removeEventListener('canplay',ready);media.removeEventListener('seeked',decoded);media.removeEventListener('error',failed);window.removeEventListener('scroll',update);window.removeEventListener('resize',update);document.removeEventListener('visibilitychange',update);};
 },[]);
 const chapter=progress<.28?0:progress<.94?1:2;
 const titles=['A meal worth saving.','A community carries it forward.','Served with care. Recorded with purpose.'];
 return <section ref={root} className={`film-journey bleed ${still?'film-still':''}`} aria-label="The journey of a rescued meal">
  <div className="film-stage">
   <div className="film-story">
   <div className="film-copy"><span className="film-eyebrow"><i/> FROM CELEBRATIONS TO COMMUNITIES</span><h1>GOOD FOOD.<br/><em>NO LOOSE ENDS.</em></h1><p>A meal can travel further.<br/>Its story should travel with it.</p><div className="film-actions"><Link href="/auth/signup">Be part of the next journey <span>↗</span></Link><a href="#passport-demo">Try the food passport ↓</a></div></div>
   <div className="film-window">
   <video ref={video} className="film-video" muted playsInline preload="auto" poster="/videos/food-journey-poster-hq.jpg" aria-hidden="true"><source media="(max-width: 900px)" src="/videos/food-journey-60fps-mobile.mp4" type="video/mp4"/><source src="/videos/food-journey-60fps-desktop.mp4" type="video/mp4"/></video>
   <div className="film-shade"/>
   <span className="film-movie-label">THE JOURNEY OF A MEAL <b>01 — 03</b></span>
   <div className="film-caption"><span>0{chapter+1} / {titles[chapter]}</span><div className="film-track"><i style={{transform:`scaleX(${progress})`}}/></div><small>{still?'A meal can connect a donor, an NGO and someone in need.':'SCROLL TO FOLLOW THE BOX ↓'} · Illustrative film</small></div>
   </div><div className="film-trust"><span>✳ Vegetarian food</span><span>QR batch records</span><span>NGO-reported handovers</span></div>
   </div>
   <div className="film-passport"><div className="film-passport-label"><span>LESS GUESSWORK. MORE ACCOUNTABILITY.</span><span aria-hidden="true">↙</span></div><FoodPassport chapter={chapter}/></div>
  </div>
 </section>;
}
