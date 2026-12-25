import {useEffect,useRef,useState} from 'react';
import {Petals} from './Petals';
import {HomeStage} from './HomeStage';

// A steel thali: the drawn stand-in for a missing photo, and the plate that fills when food is served.
export function Thali({className='',filling=false}:{className?:string;filling?:boolean}){
  return <svg className={`thali ${filling?'thali-filling':''} ${className}`} viewBox="0 0 200 140" preserveAspectRatio="xMidYMid slice" aria-hidden>
    <ellipse className="t-shade" cx="100" cy="76" rx="62" ry="60"/>
    <circle className="t-rim" cx="100" cy="70" r="60"/><circle className="t-plate" cx="100" cy="70" r="53"/>
    <g className="t-food t-rice"><path d="M76 84c0-13 10-20 23-20s23 8 23 20-10 18-23 18-23-6-23-18Z"/><path className="t-grain" d="m88 78 4-3m6-3 5 1m5 6 3 3m-22 8 5 1m8-4 5-2m-10-7 3 3"/></g>
    <g className="t-food t-roti"><path d="M118 91a19 19 0 1 1 27-22c-3 13-13 22-27 22Z"/><path className="t-char" d="m122 76 3-2m6 1 2 2m-7 6 3-1m6-10 2-1"/></g>
    {[[66,57,'dal'],[92,39,'sabzi'],[122,43,'kheer']].map(([x,y,k])=><g key={k}><circle className="t-bowl" cx={x} cy={y} r="14.5"/><circle className={`t-food t-${k}`} cx={x} cy={y} r="11"/></g>)}
  </svg>;
}

// Full-screen moment, shown once per batch on this phone.
export function Arrived({id,title,plates,people,area}:{id:string;title:string;plates?:number;people?:number;area?:string}){
  const key='food4all-served-'+id,[open,setOpen]=useState(()=>!localStorage.getItem(key)),[count,setCount]=useState(0),box=useRef<HTMLDialogElement>(null);
  useEffect(()=>{if(!open)return;box.current?.showModal();
    const total=plates||0;if(!total||matchMedia('(prefers-reduced-motion: reduce)').matches){setCount(total);return;}
    let frame=0;const began=performance.now()+700,tick=(t:number)=>{const p=Math.min(1,Math.max(0,(t-began)/1100));setCount(Math.round(total*(1-(1-p)**3)));if(p<1)frame=requestAnimationFrame(tick);};
    frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);},[open,plates]);
  if(!open)return null;
  const close=()=>{localStorage.setItem(key,'1');setOpen(false);};
  return <dialog ref={box} className="arrived" aria-labelledby="arrived-title" onClose={close}>
    <HomeStage/>
    <Petals/>
    <h1 id="arrived-title">Khana pahunch gaya</h1>
    {!!plates&&<p className="arrived-count"><strong>{count.toLocaleString('en-IN')}</strong> plates served</p>}
    <p>{title}{area?` was served at ${area}`:' was served'}{people?`, reaching ${people.toLocaleString('en-IN')} people`:''}.</p>
    <button className="primary full" autoFocus onClick={close}>See the full record</button>
  </dialog>;
}
