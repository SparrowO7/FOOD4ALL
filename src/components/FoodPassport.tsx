'use client';

import {memo, useEffect, useRef, useState} from 'react';
import Link from 'next/link';
import './food-passport.css';

const stages=[
 {name:'Packed',time:'17:10',label:'A good meal gets a new beginning.',place:'Celebration kitchen',area:'Gomti Nagar, Lucknow',image:'packing',description:'A vegetarian batch is packed and labelled for collection.',record:'Donor-provided preparation & pickup details'},
 {name:'Collected',time:'18:05',label:'A community partner takes it forward.',place:'Community Kitchen',area:'Collection recorded · Lucknow',image:'pickup',description:'The receiving NGO records collection against the same batch.',record:'NGO collection entry'},
 {name:'Served',time:'18:50',label:'The meal arrives. The story stays.',place:'Community food centre',area:'Distribution area · Lucknow',image:'handover',description:'The NGO records where the food was served and the people reached.',record:'NGO-reported distribution record'},
] as const;

/** An illustrative product demo, never an actual donation or an authenticated write. */
function FoodPassport({chapter=0,standalone=false}:{chapter?:number;standalone?:boolean}){
 const [chosen,setChosen]=useState<number|null>(null);
 const [scanning,setScanning]=useState(false);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 const index=chosen??Math.min(2,chapter);
 const stage=stages[index];
 function preview(){if(timer.current)clearTimeout(timer.current);setScanning(true);timer.current=setTimeout(()=>{setChosen(2);setScanning(false);},650);}
 return <article id="passport-demo" className={`meal-passport ${scanning?'is-scanning':''}`} aria-label="Interactive food passport demo">
  <header className="mp-header"><span className="mp-brand"><b aria-hidden="true">✳</b> FOOD4ALL INDIA</span><span className="mp-demo">ILLUSTRATIVE DEMO</span></header>
  <div className="mp-heading"><div><span className="mp-eyebrow">ONE BATCH. ONE RECORD.</span><h2>Food Passport<span>.</span></h2></div><span className="mp-number">F4A<br/><b>0267</b></span></div>
  <div className="mp-visual">
   {stages.map((s,i)=><img key={s.name} className={i===index?'is-current':''} src={`/images/journey/${s.image}-800.webp`} alt={i===index?`${s.name}: ${s.description}`:''} aria-hidden={i!==index} width={800} height={450} loading="lazy"/>)}
   <span className="mp-stage-label"><i/> {stage.name.toUpperCase()} · {stage.time}</span>
   <button type="button" className="mp-qr" onClick={preview} aria-label="Preview this sample batch’s QR journey" disabled={scanning}><img src="/images/passport-demo-qr.svg" alt="QR for the local demo passport page" width={84} height={84}/><span>{scanning?'OPENING…':'PREVIEW QR ↗'}</span></button>
   <div className="mp-scan-line" aria-hidden="true"/>
  </div>
  <div className="mp-perforation" aria-hidden="true"/>
  <nav className="mp-tabs" aria-label="Explore the sample meal journey">{stages.map((s,i)=><button key={s.name} type="button" aria-pressed={index===i} onClick={()=>{if(timer.current)clearTimeout(timer.current);setScanning(false);setChosen(i);}}><span>{i<index?'✓':`0${i+1}`}</span>{s.name}<small>{s.time}</small></button>)}</nav>
  <div className="mp-record" aria-live="polite" aria-atomic="true">
   <span className="mp-eyebrow">{index===2?'WHERE THE FOOD WAS SERVED':index===1?'WHO COLLECTED THE BATCH':'WHERE THE JOURNEY BEGAN'}</span>
   <h3>{stage.place}</h3><p className="mp-area"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 18s6-6.2 6-11A6 6 0 0 0 4 7c0 4.8 6 11 6 11Z"/><circle cx="10" cy="7" r="2"/></svg>{stage.area}</p>
   <div className="mp-stats"><div><strong>120</strong><span>{index===2?'servings recorded':'estimated servings'}</span></div><div><strong>{index===2?'94':'—'}</strong><span>people reached</span></div><div><strong>Veg<span className="mp-veg-dot"/></strong><span>food category</span></div></div>
   <p className="mp-record-note">{stage.record} · Sample data</p>
  </div>
  <footer className="mp-footer"><span>Sample names, times & counts.<br/>QR viewing does not confirm a delivery.</span>{chosen!==null?<button type="button" onClick={()=>setChosen(null)}>{standalone?'Reset demo ↻':'Follow the film ↻'}</button>:<button type="button" onClick={preview} disabled={scanning}>Explore the record ↗</button>}</footer>
  <Link className="mp-full-record" href="/passport-demo">Open demo passport <span aria-hidden="true">↗</span></Link>
 </article>;
}
export default memo(FoodPassport);
