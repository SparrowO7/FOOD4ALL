'use client';

import {useState} from 'react';
import Link from 'next/link';

const roles = {
 donor: {label:'Lawn / donor',intent:'I have extra food',title:'A celebration ends.\nA meal begins.',description:'Give good vegetarian food its next chapter. Connect your surplus with an NGO that can collect it.',steps:['Pack & label','NGO collection','Recorded handover'],ready:'Food details, portions and a safe pickup window.',action:'Explore donor onboarding'},
 ngo: {label:'NGO partner',intent:'We can collect food',title:'Be the link.\nBring a meal closer.',description:'Turn a nearby donor’s surplus into a meal for someone who needs it. Collect, serve and record the handover.',steps:['Find a batch','Collect & serve','Scan & record'],ready:'Organisation details, service area and collection capacity.',action:'Explore NGO onboarding'},
} as const;

/** The current private pilot accepts approved admins only; do not imply signup is open. */
export default function RescueEntry(){
 const [role,setRole]=useState<'donor'|'ngo'>('donor');
 const selected=roles[role];
 return <div className="rescue-entry">
  <span className="rescue-eyebrow"><i aria-hidden="true"/> FOOD4ALL INDIA · FOOD TO LIFE</span>
  <h1>{selected.title.split('\n').map((line,i)=><span key={i}>{line}</span>)}</h1>
  <p className="rescue-intro">{selected.description}</p>
  <div className="rescue-choices" role="group" aria-label="Choose how you want to help">
   {(Object.keys(roles) as Array<keyof typeof roles>).map((key)=><button type="button" key={key} aria-pressed={role===key} aria-controls="rescue-next-step" onClick={()=>setRole(key)}>
    <span className="rescue-role-icon" aria-hidden="true">{key==='donor'?<svg viewBox="0 0 32 32" fill="none"><path d="M4 12h24v14H4zM2 7h28v5H2zM16 7v19"/><path d="M16 7C8 7 8 1 12 2c3 1 4 5 4 5Zm0 0c8 0 8-6 4-5-3 1-4 5-4 5Z"/></svg>:<svg viewBox="0 0 32 32" fill="none"><path d="M2 7h18v17H2zM20 13h6l4 5v6H20M20 18h10"/><circle cx="8" cy="25" r="3"/><circle cx="25" cy="25" r="3"/></svg>}</span>
    <span><small>{roles[key].label}</small><strong>{roles[key].intent}</strong></span><span className="rescue-radio" aria-hidden="true">{role===key?'✓':''}</span>
   </button>)}
  </div>
  <div id="rescue-next-step" className="rescue-next" aria-live="polite" aria-atomic="true">
   <ol className="rescue-route">{selected.steps.map((step,i)=><li key={step}><b>0{i+1}</b><span>{step}</span></li>)}</ol>
   <p className="rescue-ready"><strong>Have ready</strong> {selected.ready}</p>
   <Link className="rescue-action" href="/auth/signup">{selected.action}<span aria-hidden="true">↗</span></Link>
  </div>
  <div className="rescue-access"><span>Private pilot · Donor & NGO access opens by company approval. Currently admin access only.</span><Link href="/auth/login">Admin sign in ↗</Link></div>
 </div>;
}
