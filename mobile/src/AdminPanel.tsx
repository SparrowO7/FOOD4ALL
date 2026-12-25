import {useEffect,useState} from 'react';
import {Capacitor} from '@capacitor/core';
import {Filesystem,Directory,Encoding} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';
import {db,unwrap,fmt,statusLabel,type Row} from './data';
import ScreenVisual from './ScreenVisual';import HomeLive,{FoodPhoto,Ring,Veg} from './HomeLive';

const FOOD_FILTERS=[['all','All'],['available','Available'],['claimed','Claimed'],['picked_up','On the way'],['delivered','At the NGO'],['completed','Served'],['expired','Expired'],['draft','Draft'],['cancelled','Cancelled'],['rejected','Refused'],['pickup_scheduled','Scheduled']];
const NGO_FILTERS=[['all','All'],['pending','To review'],['verified','Verified'],['rejected','Rejected']];
const DID:Record<string,string>={draft:'was saved as a draft',available:'is ready for an NGO',claimed:'was claimed by an NGO',picked_up:'was collected',delivered:'reached the NGO',completed:'was served',expired:'passed its use-before time',cancelled:'was cancelled',rejected:'was refused',pickup_scheduled:'has a pickup scheduled'};
const LIVE_NOW=['available','claimed','picked_up','delivered','pickup_scheduled'];
const short=(v:string)=>v?new Date(v).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):'Time not recorded';
const day=(v:string)=>v?new Date(v).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',weekday:'long',day:'numeric',month:'long'}):'Date not recorded';
const label=(list:string[][],v:string)=>list.find(([k])=>k===v)?.[1]??v;
function Chips({list,value,onPick,name}:{list:string[][];value:string;onPick:(v:string)=>void;name:string}){return <div className="chips" role="group" aria-label={name}>{list.map(([v,l])=><button key={v} aria-pressed={value===v} onClick={()=>onPick(v)}>{l}</button>)}</div>;}
function Nothing({title,text}:{title:string;text:string}){return <div className="nothing"><FoodPhoto/><h2>{title}</h2><p>{text}</p></div>;}

export default function AdminPanel({profile,refresh,onRefresh,initial='overview'}:{profile:Row;refresh:number;onRefresh:()=>void;initial?:string}){
  const [tab,setTab]=useState(initial),[filter,setFilter]=useState('all'),[page,setPage]=useState(0),[rows,setRows]=useState<Row[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(false),[review,setReview]=useState<{ngo:Row;approve:boolean}|null>(null);
  useEffect(()=>{let active=true;setRows([]);setError('');setLoading(true);
    async function load(){
      if(profile.role!=='admin')throw Error('Administrator access required.');
      // These are authenticated queries. Database policies independently enforce admin access.
      if(tab==='overview')return; // HomeLive loads its own records.
      let result;
      if(tab==='ngos'){let q=db.from('ngos').select('*').order('id');if(filter!=='all')q=q.eq('verification_status',filter);result=await q.range(page*50,page*50+49);}
      else if(tab==='batches'){let q=db.from('donations').select('*').order('created_at',{ascending:false}).order('id');if(filter!=='all')q=q.eq('status',filter);result=await q.range(page*50,page*50+49);}
      else if(tab==='reports')result=await db.from('deliveries').select('*').order('delivered_at',{ascending:false}).order('id').range(page*50,page*50+49);
      else result=await db.from('donation_events').select('*').order('created_at',{ascending:false}).order('id').range(page*50,page*50+49);
      const data=unwrap(result) as Row[];
      // Reports and history only hold a batch id; look the names up so people can read them.
      const ids=tab==='reports'||tab==='activity'?[...new Set(data.map(r=>r.donation_id).filter(Boolean))]:[];
      const names=ids.length?unwrap(await db.from('donations').select('id,title').in('id',ids)) as Row[]:[];
      if(active){setTitles(Object.fromEntries(names.map(f=>[f.id,f.title])));setRows(data);}
    }
    load().catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};
  },[profile.id,profile.role,refresh,tab,filter,page]);
  const [titles,setTitles]=useState<Record<string,string>>({});
  function choose(value:string){setTab(value);setFilter('all');setPage(0);setReview(null);setError('');}
  async function saveReview(){if(!review||profile.role!=='admin')return;setBusy(true);setError('');
    try{const {ngo,approve}=review;const changed=unwrap(await db.from('ngos').update({verification_status:approve?'verified':'rejected',verified_by:profile.id,verified_at:new Date().toISOString()}).eq('id',ngo.id).eq('verification_status','pending').select('id').maybeSingle());if(!changed)throw Error('This request was already reviewed or your access changed. Refresh and check.');setReview(null);onRefresh();}
    catch(e:any){setError(e.message);}finally{setBusy(false);}
  }
  async function exportCsv(){setBusy(true);setError('');try{
    const keys=['donation_id','servings_delivered','people_reached','distribution_area','delivered_at'];
    const csv=[keys.join(','),...rows.map(r=>keys.map(k=>{let v=String(r[k]??'');if(/^[=+@\-\t\r]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"';}).join(','))].join('\r\n');
    if(Capacitor.isNativePlatform()){const file=await Filesystem.writeFile({path:'food4all-distribution-report.csv',data:csv,encoding:Encoding.UTF8,directory:Directory.Cache});await Share.share({title:'Food4All India distribution report',files:[file.uri]});}
    else{const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='food4all-distribution-report.csv';a.click();URL.revokeObjectURL(url);}
  }catch(e:any){setError(e.message);}finally{setBusy(false);}}
  if(profile.role!=='admin')return <p role="alert" className="notice">Administrator access required.</p>;
  const ready=!loading&&!error,pick=(v:string)=>{setFilter(v);setPage(0);setReview(null);},open=(id:string)=>{window.location.hash='/batch/'+id;},now=Date.now();
  const served=rows.reduce((n,r)=>n+(Number(r.servings_delivered)||0),0),people=rows.reduce((n,r)=>n+(Number(r.people_reached)||0),0);
  return <>{initial==='ngos'?<><ScreenVisual name="ngo"/><div className="page-head"><h1>NGOs</h1><p>Only verified NGOs can claim food.</p></div></>:<div className="admin-tabs" role="group" aria-label="Admin sections">{[['overview','Today'],['batches','Food'],['reports','Reports'],['activity','History']].map(([value,text])=><button key={value} aria-pressed={tab===value} onClick={()=>choose(value)}>{text}</button>)}</div>}
    {error&&<p role="alert" className="notice">{error}</p>}
    {tab==='ngos'&&<Chips name="Filter NGOs" list={NGO_FILTERS} value={filter} onPick={pick}/>}
    {tab==='batches'&&<Chips name="Filter food" list={FOOD_FILTERS} value={filter} onPick={pick}/>}
    {loading&&tab!=='overview'&&<div className="skeletons" role="status" aria-label="Loading records"><i/><i/><i/></div>}
    {ready&&tab==='overview'&&<HomeLive refresh={refresh} onReview={()=>{window.location.hash='/admin';}} onBatches={()=>choose('batches')}/>}
    {ready&&tab==='ngos'&&<div className="ngo-list">{rows.map(n=><section className="ngo" key={n.id}>
      <div className="ngo-top"><span className="ngo-mark" aria-hidden>{String(n.org_name||'?').trim().charAt(0).toUpperCase()}</span><div><h2>{n.org_name||'Unnamed organisation'}</h2><span className={'chip is-'+n.verification_status}>{label(NGO_FILTERS,n.verification_status)}</span></div></div>
      <dl><div><dt>Contact</dt><dd>{n.contact_person||'Not recorded'}</dd></div><div><dt>Address</dt><dd>{n.address||'Not recorded'}</dd></div><div><dt>Registration</dt><dd>{n.registration_no||'Not recorded'}</dd></div><div><dt>Food licence</dt><dd>{n.fssai_licence_no||n.licence_not_required_note||'Not recorded'}</dd></div>{n.verified_at&&<div><dt>Reviewed</dt><dd>{short(n.verified_at)}</dd></div>}</dl>
      {n.contact_phone&&<a className="secondary full call" href={'tel:'+String(n.contact_phone).replace(/[^+\d]/g,'')}>Call {n.contact_phone}</a>}
      {n.verification_status==='pending'&&(review&&review.ngo.id===n.id?<div className="notice ask" role="alert"><strong>{review.approve?'Verify':'Reject'} {n.org_name}?</strong><p>Check the registration and contact details first. Your admin ID and the review time will be recorded.</p><div className="pair"><button className="secondary" disabled={busy} onClick={()=>setReview(null)}>Back</button><button className={review.approve?'primary':'danger'} disabled={busy} onClick={saveReview}>{busy?'Saving…':review.approve?'Verify NGO':'Reject NGO'}</button></div></div>:<div className="pair"><button className="secondary" onClick={()=>setReview({ngo:n,approve:false})}>Reject</button><button className="primary" onClick={()=>setReview({ngo:n,approve:true})}>Verify NGO</button></div>)}
    </section>)}{!rows.length&&<Nothing title={filter==='all'?'No NGO yet':'Nothing here'} text={filter==='all'?'Your first partner NGO will appear here for review.':'No NGO matches this filter.'}/>}</div>}
    {ready&&tab==='batches'&&<div className="food-list">{rows.map(f=>{const live=LIVE_NOW.includes(f.status),late=live&&new Date(f.best_before).getTime()<=now;return <button className={'food-row'+(live?'':' quiet')} key={f.id} onClick={()=>open(f.id)}><div className="food-pic"><FoodPhoto path={f.photo_url}/>{live&&<Ring food={f} now={now}/>}</div><div className="food-text"><strong><Veg/>{f.title}</strong><span>{f.quantity_desc}</span><span className={'chip is-'+(late?'expired':f.status)}>{late?'Time over':label(FOOD_FILTERS,f.status)}</span></div></button>;})}{!rows.length&&<Nothing title={filter==='all'?'No food yet':'Nothing here'} text={filter==='all'?'Food shared by a lawn will show up here.':'No food matches this filter.'}/>}</div>}
    {ready&&tab==='reports'&&(rows.length?<><section className="tally"><strong>{served.toLocaleString('en-IN')}</strong><span>plates served</span><p>{people>0?people.toLocaleString('en-IN')+' people reached in ':'From '}{rows.length} {rows.length===1?'delivery':'deliveries'}{page||rows.length===50?' on this page':''}. NGOs report these numbers; they are not independently checked.</p></section><div className="lines">{rows.map(r=><button className="line" key={r.id} onClick={()=>open(r.donation_id)}><b>{r.servings_delivered??'?'}</b><span><strong>{titles[r.donation_id]||'Food batch'}</strong><small>{r.distribution_area||'Area not recorded'}</small><small>{r.people_reached!=null?r.people_reached+' people, ':''}{short(r.delivered_at)}</small></span></button>)}</div><button className="secondary full" disabled={busy} onClick={exportCsv}>{busy?'Preparing file…':'Export this page as CSV'}</button></>:<Nothing title="No report yet" text="When an NGO serves the food, its plate count appears here."/>)}
    {ready&&tab==='activity'&&(rows.length?<div className="feed">{rows.map((e,i)=><div key={e.id}>{(i===0||day(e.created_at)!==day(rows[i-1].created_at))&&<h2>{day(e.created_at)}</h2>}<button className={'feed-row is-'+e.to_status} onClick={()=>open(e.donation_id)}><i aria-hidden/><span><strong>{titles[e.donation_id]||'Food batch'}</strong> {DID[e.to_status]||'changed to '+e.to_status}<small>{e.created_at?new Date(e.created_at).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit'}):''}{e.actor_role?' by '+(e.actor_role==='ngo'?'NGO':e.actor_role):''}</small>{e.reason&&<em>{String(e.reason).replaceAll('_',' ')}</em>}{e.note&&<em>{e.note}</em>}</span></button></div>)}</div>:<Nothing title="No history yet" text="Every handover is saved here with its time."/>)}
    {ready&&tab!=='overview'&&(page>0||rows.length===50)&&<div className="pair pager"><button className="secondary" disabled={!page} onClick={()=>setPage(page-1)}>Newer</button><button className="secondary" disabled={rows.length<50} onClick={()=>setPage(page+1)}>Older</button></div>}
  </>;
}
