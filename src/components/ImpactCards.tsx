import type {ImpactSummary} from '@/types/database';
import CountUp from './CountUp';
import {IMPACT_LABELS} from '@/lib/impact-labels';

export default function ImpactCards({data}:{data:ImpactSummary}) {
 const items=[['meals_served','Delivered servings'],['donations_completed','Completed handovers'],['active_volunteers','Assigned pickups'],['partner_ngos','Claiming organisations'],['missed_expired','Expired batches']] as const;
 return <div className="grid grid-cols-2 gap-0 border-y border-[#78906140] lg:grid-cols-5">{items.map(([key,detail],index)=><div key={key} className={`min-w-0 border-b border-[#78906130] px-4 py-7 sm:px-6 ${index===4?'col-span-2 bg-[#e8921b0c] lg:col-span-1':''}`}>
 <span className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-600 dark:text-[#bdd0b3]">{IMPACT_LABELS[key]}</span>
 <strong className={`my-5 block text-4xl font-bold tracking-tighter sm:text-5xl ${index===4?'text-amber-800 dark:text-[#efc277]':'text-[#18301d] dark:text-[#c5f46e]'}`}><CountUp value={Number(data[key]??0)}/></strong>
 <span className="text-xs text-slate-600 dark:text-[#adbea5]">{detail}</span>
 </div>)}</div>;
}
