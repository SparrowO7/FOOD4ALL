'use client';

import {useEffect, useRef, useState} from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import './journey-hero.css';

const LoadingGlobe = dynamic(() => import('./globe/LoadingGlobe'), {ssr:false});

/** Download once, then scrub a local blob: no network seek stalls during the story. */
export default function JourneyHero() {
 const root=useRef<HTMLElement>(null), video=useRef<HTMLVideoElement>(null);
 const [phase,setPhase]=useState<'loading'|'ready'|'failed'>('loading');
 const [percent,setPercent]=useState(0), [globe,setGlobe]=useState(true);
 useEffect(()=>{if(phase!=='ready')return;const timer=window.setTimeout(()=>setGlobe(false),1100);return()=>clearTimeout(timer);},[phase]);
 useEffect(()=>{
  const section=root.current, media=video.current;
  if(!section||!media)return;
  const abort=new AbortController();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let disposed=false, url='', frame=0, previous=0, target=0, shown=0, ready=false;
  const nav=document.querySelector('.food-nav');
  const measure=()=>section.style.setProperty('--journey-nav',`${nav?.getBoundingClientRect().height ?? 80}px`);
  const sizing=new ResizeObserver(measure);if(nav)sizing.observe(nav);measure();
  const tick=(now:number)=>{
   frame=0;if(disposed||document.hidden||!ready)return;
   const dt=Math.min(.05,(now-(previous||now-16))/1000);previous=now;
   shown=reduced?target:shown+(target-shown)*(1-Math.exp(-dt/.16));
   if(Math.abs(target-shown)<.0003)shown=target;
   const time=Math.round(shown*Math.max(0,media.duration-.04)*60)/60;
   if(!media.seeking&&Math.abs(media.currentTime-time)>1/120)media.currentTime=time;
   if(Math.abs(target-shown)>.0001||Math.abs(media.currentTime-time)>1/120)frame=requestAnimationFrame(tick);
  };
  const update=()=>{
   const b=section.getBoundingClientRect(), stage=section.firstElementChild as HTMLElement;
   target=Math.max(0,Math.min(1,((nav?.getBoundingClientRect().height??80)-b.top)/Math.max(1,section.offsetHeight-stage.offsetHeight)));
   if(!frame){previous=0;frame=requestAnimationFrame(tick);}
  };
  const decoded=()=>{if(!frame)frame=requestAnimationFrame(tick);};
  const loaded=()=>{if(disposed)return;ready=true;update();setPhase('ready');};
  const failed=()=>{if(!disposed){ready=false;setPhase('failed');}};
  media.addEventListener('loadeddata',loaded);media.addEventListener('error',failed);media.addEventListener('seeked',decoded);
  window.addEventListener('scroll',update,{passive:true});document.addEventListener('visibilitychange',update);
  // Give the lightweight scene its first paint before starting the large download.
  const timer=window.setTimeout(async()=>{
   try {
    const src=innerWidth<=900?'/videos/food-journey-60fps-mobile.mp4':'/videos/food-journey-60fps-desktop.mp4';
    const response=await fetch(src,{signal:abort.signal});if(!response.ok)throw new Error('Film unavailable');
    const total=Number(response.headers.get('content-length'));
    const reader=response.body?.getReader();if(!reader)throw new Error('Film stream unavailable');
    const chunks:Uint8Array<ArrayBuffer>[]= [];let received=0;
    while(true){const result=await reader.read();if(result.done)break;chunks.push(result.value as Uint8Array<ArrayBuffer>);received+=result.value.byteLength;if(!disposed&&total>0)setPercent(Math.min(99,Math.floor(received/total*100)));}
    if(disposed)return;
    url=URL.createObjectURL(new Blob(chunks,{type:'video/mp4'}));media.src=url;media.load();setPercent(100);
   } catch(error){if(!abort.signal.aborted)failed();}
  },process.env.NODE_ENV==='development'&&new URLSearchParams(location.search).has('preview-loading')?15000:700);
  return()=>{disposed=true;clearTimeout(timer);abort.abort();cancelAnimationFrame(frame);sizing.disconnect();window.removeEventListener('scroll',update);document.removeEventListener('visibilitychange',update);media.removeEventListener('loadeddata',loaded);media.removeEventListener('error',failed);media.removeEventListener('seeked',decoded);media.removeAttribute('src');media.load();if(url)URL.revokeObjectURL(url);};
 },[]);
 return <section ref={root} className={`journey-hero bleed journey-${phase}`} aria-label="The journey of a rescued meal">
  <div className="journey-stage">
   <video ref={video} className="journey-video" muted playsInline preload="none" aria-hidden="true"/>
   {globe&&<div className="journey-loader" onTransitionEnd={e=>{if(e.target===e.currentTarget&&phase==='ready')setGlobe(false);}}><LoadingGlobe/></div>}
   <div className="journey-scrim"/>
   <div className="journey-copy"><span>FOOD4ALL INDIA · EVERY MEAL MATTERS</span><h1>FOOD TO<br/><em>LIFE.</em></h1><p>When the celebration ends,<br/>a new story begins.</p><div className="journey-actions"><Link href="/auth/signup">Share a food batch ↗</Link><a href="#journey">Explore the platform ↓</a></div></div>
   <div className="journey-status"><span role="status" aria-live="polite">{phase==='loading'?'Preparing the meal’s journey':phase==='failed'?'The film couldn’t load. You can still explore below.':'Scroll to follow the box ↓'}</span><small>{phase==='loading'?`${percent}% · Explore while the film loads`:phase==='ready'?'Illustrative film · Vegetarian food':'Food4All India · Every meal matters'}</small>{phase==='loading'&&<div className="journey-load-track"><i style={{transform:`scaleX(${percent/100})`}}/></div>}</div>
  </div>
 </section>;
}
