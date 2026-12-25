import {useEffect,useRef,useState,type PointerEvent} from 'react';
import {WIDE} from './Scene';
import {calm} from './Petals';
import portFilm from './assets/home-turn-port.mp4';
import landFilm from './assets/home-turn-land.mp4';
import portStill from './assets/home-turn-port.webp';
import landStill from './assets/home-turn-land.webp';

// Dragging across the whole hero turns the thali by this share of a full circle.
const SPAN=.55;

/** The 3D thali behind the Home hero. Turns by itself; a sideways drag turns it by hand. */
export function HomeStage(){
  const [wide,setWide]=useState(()=>matchMedia(WIDE).matches);
  const [shown,setShown]=useState(false);
  const box=useRef<HTMLDivElement>(null),film=useRef<HTMLVideoElement>(null);
  const s=useRef({drag:false,seen:true,x:0,at:0,speed:0,stamp:0,raf:0});

  useEffect(()=>{const m=matchMedia(WIDE),f=()=>{setShown(false);setWide(m.matches)};m.addEventListener('change',f);return()=>m.removeEventListener('change',f)},[]);

  const auto=()=>{const v=film.current,c=s.current;if(!v)return;
    if(!calm()&&!c.drag&&!c.raf&&c.seen&&!document.hidden)v.play().catch(()=>{});else v.pause()};

  useEffect(()=>{
    const v=film.current,b=box.current,c=s.current;if(!v||!b)return;
    const io=new IntersectionObserver(([e])=>{c.seen=e.isIntersecting;auto()},{threshold:.15});
    io.observe(b);document.addEventListener('visibilitychange',auto);auto();
    return()=>{io.disconnect();document.removeEventListener('visibilitychange',auto);cancelAnimationFrame(c.raf);c.raf=0;c.drag=false};
  },[wide]);

  // One seek at a time, so a slow phone skips frames instead of queueing them.
  const show=()=>{const v=film.current;if(!v||!v.duration||v.seeking)return;
    const d=v.duration,t=((s.current.at%d)+d)%d;if(Math.abs(v.currentTime-t)>.02)v.currentTime=Math.min(t,d-.04)};

  const down=(e:PointerEvent<HTMLDivElement>)=>{const v=film.current,c=s.current;if(!v||!v.duration)return;
    cancelAnimationFrame(c.raf);c.raf=0;c.drag=true;c.x=e.clientX;c.at=v.currentTime;c.speed=0;c.stamp=e.timeStamp;
    e.currentTarget.setPointerCapture(e.pointerId);auto()};
  const move=(e:PointerEvent<HTMLDivElement>)=>{const v=film.current,c=s.current;if(!c.drag||!v)return;
    const by=(e.clientX-c.x)/e.currentTarget.clientWidth*v.duration*SPAN,dt=Math.max(8,e.timeStamp-c.stamp);
    c.x=e.clientX;c.stamp=e.timeStamp;c.at+=by;c.speed=c.speed*.6+by/dt*.4;setShown(true);show()};
  const up=()=>{const c=s.current;if(!c.drag)return;c.drag=false;let last=performance.now();
    if(calm()){show();return}
    const glide=(now:number)=>{const dt=Math.min(40,now-last);last=now;c.at+=c.speed*dt;c.speed*=Math.pow(.994,dt);show();
      if(Math.abs(c.speed)>.0004)c.raf=requestAnimationFrame(glide);else{c.raf=0;auto()}};
    c.raf=requestAnimationFrame(glide)};

  return <div ref={box} className="hl-stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
    <img src={wide?landStill:portStill} alt="" draggable={false}/>
    <video key={wide?'l':'p'} ref={film} src={wide?landFilm:portFilm} muted loop playsInline preload="auto" data-on={shown} onPlaying={()=>setShown(true)} onSeeked={show} tabIndex={-1} aria-hidden="true"/>
  </div>;
}
