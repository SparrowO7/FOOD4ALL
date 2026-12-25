import thaliEmpty from './assets/thali-empty.webp';
import {HomeStage} from './HomeStage';
import {useEffect,useState} from 'react';
import {db,unwrap,photoUrl,type Row} from './data';

type Data={foods:Row[];ngos:Record<string,string>;byTeam:Record<string,boolean>;plates:number;reports:number;pending:number;counts:Record<string,number>;servedToday:Set<string>};
const LIVE=['available','claimed','picked_up','delivered'];
const STOPS=['Lawn','On the way','NGO','Served'];
const go=(path:string)=>{window.location.hash=path;};
const left=(d:Row,now:number)=>new Date(d.best_before).getTime()-now;
/* Midnight in India, whatever the phone's own time zone is. */
function indiaMidnight(now:number){const shift=5.5*36e5;return new Date(Math.floor((now+shift)/864e5)*864e5-shift).toISOString();}
export function timeLeft(ms:number){if(ms<=0)return {n:'Over',u:''};const m=Math.floor(ms/6e4);if(m<60)return {n:String(Math.max(m,1)),u:'min left'};if(m<1440){const h=Math.floor(m/60);return {n:m%60>=30&&h<10?h+'½':String(h),u:'hr left'};}return {n:String(Math.floor(m/1440)),u:'days left'};}
const plates=(d:Row)=>d.servings_estimate?`${d.servings_estimate} plates`:d.quantity_desc||'Amount not recorded';

async function load():Promise<Data>{
  const count=async(table:string,column:string,value:string)=>{const r=await db.from(table).select('id',{count:'exact',head:true}).eq(column,value);unwrap(r);return r.count??0;};
  const states=[['Available','available'],['In collection','claimed'],['Collected','picked_up'],['With NGO','delivered'],['Completed','completed'],['Expired','expired']];
  const [live,today,pending,...totals]=await Promise.all([
    db.from('donations').select('*').in('status',LIVE).order('best_before').limit(30),
    db.from('deliveries').select('donation_id,servings_delivered,delivered_at').gte('delivered_at',indiaMidnight(Date.now())).order('delivered_at',{ascending:false}).limit(1000),
    count('ngos','verification_status','pending'),
    ...states.map(([,value])=>count('donations','status',value)),
  ]);
  const reports=unwrap(today as any) as Row[];let foods=unwrap(live as any) as Row[];
  const newest=reports[0]?.donation_id;
  if(newest&&!foods.some(f=>f.id===newest))foods=[...foods,...(unwrap(await db.from('donations').select('*').eq('id',newest)) as Row[])];
  const ngoIds=[...new Set(foods.map(f=>f.claimed_by_ngo).filter(Boolean))],moving=foods.filter(f=>f.status==='picked_up').map(f=>f.id);
  const [names,events]=await Promise.all([
    ngoIds.length?db.from('ngos').select('id,org_name').in('id',ngoIds).then(r=>unwrap(r) as Row[]):[],
    moving.length?db.from('donation_events').select('donation_id,actor_role,created_at').eq('to_status','picked_up').in('donation_id',moving).order('created_at').then(r=>unwrap(r) as Row[]):[],
  ]);
  return {foods,ngos:Object.fromEntries(names.map(n=>[n.id,n.org_name])),byTeam:Object.fromEntries(events.map(e=>[e.donation_id,e.actor_role==='admin'])),
    plates:reports.reduce((sum,r)=>sum+(Number(r.servings_delivered)||0),0),reports:reports.length,pending,
    counts:Object.fromEntries(states.map(([label],i)=>[label,totals[i] as number])),servedToday:new Set(reports.map(r=>r.donation_id))};
}

/* Where the food is now, and the one sentence that explains it. */
function place(d:Row,data:Data){
  const ngo=data.ngos[d.claimed_by_ngo]||'the NGO';
  if(d.status==='completed'||data.servedToday.has(d.id))return {stop:3,line:`Served by ${ngo}`,next:'See the record'};
  if(d.status==='delivered')return {stop:2,line:`${ngo} has it. Serving is next`,next:'Open this food'};
  if(d.status==='picked_up')return data.byTeam[d.id]?{stop:1,line:`With you, going to ${ngo}`,next:'Open delivery'}:{stop:1,line:`${ngo} collected it`,next:'Open this food'};
  if(d.status==='claimed')return {stop:0,line:`Ready to collect for ${ngo}`,next:'Collect this food'};
  return {stop:0,line:'At the lawn, waiting for an NGO',next:'Open this food'};
}

export function FoodPhoto({path}:{path?:string|null}){
  const [src,setSrc]=useState<string|null>(null);
  useEffect(()=>{let on=true;setSrc(null);photoUrl(path).then(u=>{if(on)setSrc(u);}).catch(()=>{});return()=>{on=false;};},[path]);
  return src?<img className="hl-photo" src={src} alt="" onError={()=>setSrc(null)}/>:<img className="hl-photo hl-plate" src={thaliEmpty} alt=""/>;
}

export function Ring({food,now}:{food:Row;now:number}){
  const ms=left(food,now),start=new Date(food.prepared_at||food.created_at).getTime(),whole=new Date(food.best_before).getTime()-start;
  const part=whole>0?Math.min(1,Math.max(0,ms/whole)):0,{n,u}=timeLeft(ms),mood=ms<=0?'over':ms<=2*36e5?'soon':'fine';
  return <span className={'hl-ring '+mood} role="img" aria-label={ms<=0?'Use-before time is over':`${n} ${u}`}><svg viewBox="0 0 64 64" aria-hidden><circle cx="32" cy="32" r="28"/><circle className="hl-ring-left" cx="32" cy="32" r="28" pathLength="100" strokeDasharray={`${part*100} 100`}/></svg><b>{n}</b>{u&&<small>{u}</small>}</span>;
}

export const Veg=()=><span className="hl-veg" role="img" aria-label="Vegetarian"/>;

export function Track({stop}:{stop:number}){
  return <ol className="hl-track" style={{'--stop':stop} as any}>{STOPS.map((name,i)=><li key={name} className={i<stop||stop===3?'done':i===stop?'now':''} aria-current={i===stop?'step':undefined}><i aria-hidden/><span>{name}</span></li>)}</ol>;
}

export default function HomeLive({refresh,onReview,onBatches}:{refresh:number;onReview:()=>void;onBatches:()=>void}){
  const [data,setData]=useState<Data|null>(null),[error,setError]=useState(''),[now,setNow]=useState(Date.now());
  useEffect(()=>{let on=true;setError('');load().then(d=>{if(on)setData(d);}).catch(e=>{if(on)setError(e.message);});return()=>{on=false;};},[refresh]);
  useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),6e4);return()=>clearInterval(id);},[]);
  if(error)return <p role="alert" className="notice">{error}</p>;
  if(!data)return <div className="hl"><div className="hl-hero hl-wait" role="status"><HomeStage/><span className="hl-sr">Loading today’s food</span></div></div>;
  const rank=(d:Row)=>data.servedToday.has(d.id)||d.status==='completed'?5:d.status!=='delivered'&&left(d,now)<=0?6:({picked_up:0,claimed:1,delivered:2,available:3} as Record<string,number>)[d.status]??4;
  const sorted=[...data.foods].sort((a,b)=>rank(a)-rank(b)||left(a,now)-left(b,now)),hero=sorted[0],rest=sorted.slice(1);
  const at=hero&&place(hero,data),stale=hero&&at.stop<2&&left(hero,now)<=0;
  return <div className="hl">
    {hero?<section className="hl-hero" aria-label="Food on its journey"><HomeStage/>
      <div className="hl-hero-top"><Veg/>{at.stop<3&&<Ring food={hero} now={now}/>}</div>
      <div className="hl-hero-body"><div className="hl-name">{hero.photo_url&&<span className="hl-thumb"><FoodPhoto path={hero.photo_url}/></span>}<div><h1>{hero.title}</h1><p>{plates(hero)}</p></div></div><Track stop={at.stop}/><p className={stale?'hl-line over':'hl-line'}>{stale?'Use-before time is over. Do not serve this food':at.line}</p>
        <button className="primary full" onClick={()=>go('/batch/'+hero.id)}>{stale?'Open this food':at.next}</button></div>
    </section>:<section className="hl-hero hl-empty"><HomeStage/><div className="hl-hero-body"><h1>No food right now</h1><p>When a lawn adds extra food, its journey starts here.</p><button className="primary full" onClick={onBatches}>See past food</button></div></section>}
    <p className="hl-today">{data.plates>0?<><strong>{data.plates.toLocaleString('en-IN')}</strong> plates served today</>:data.reports>0?'Food served today, plates not counted':'No plates served yet today'}</p>
    {data.pending>0&&<button className="hl-ask" onClick={onReview}><span>{data.pending===1?'1 NGO is':`${data.pending} NGOs are`} waiting for your check</span><b>Review</b></button>}
    {rest.length>0&&<section><h2>Other food</h2><div className="hl-cards">{rest.map(d=>{const p=place(d,data);return <button className="hl-card" key={d.id} onClick={()=>go('/batch/'+d.id)}><FoodPhoto path={d.photo_url}/>{p.stop<3&&<Ring food={d} now={now}/>}<span className="hl-card-text"><strong><Veg/>{d.title}</strong><span>{plates(d)}, {p.stop===0?(d.status==='claimed'?'ready to collect':'at the lawn'):p.stop===1?'on the way':p.stop===2?'with the NGO':'served'}</span></span></button>;})}</div></section>}
    <details className="hl-all"><summary>All-time counts</summary><dl>{Object.entries(data.counts).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><p>Plates are reported by NGOs. They cannot be changed from this screen.</p></details>
  </div>;
}
