'use client';
import {useState} from 'react';import {useRouter} from 'next/navigation';import {adminCollect,ngoCollect,ngoConfirmReceived,ngoDistribute} from '@/lib/actions';
type Mode='pickup'|'collect'|'receive'|'distribute';
const COPY:Record<Mode,{title:string;text:string;button:string}>={
 pickup:{title:'Pick up from the lawn',text:'Check the food and its use-before time. Confirm once you have collected it and are taking it to the NGO.',button:'Confirm pickup from the lawn'},
 collect:{title:'Collect directly from the lawn',text:'Inspect the food and its use-before time before accepting it. Confirm once your NGO has collected the batch.',button:'Confirm NGO collection'},
 receive:{title:'Confirm food received',text:'The Food4All team is bringing this food. Inspect it, then confirm once it has reached your NGO.',button:'Confirm food received'},
 distribute:{title:'Record food distribution',text:'Submit after serving the food. Record actual servings, people reached and area; recipient names are not needed.',button:'Confirm distribution — done'},
};
// carried: the Food4All owner took the food from the lawn, so the NGO confirms receipt before distributing.
export default function NgoDistribution({id,status,admin=false,carried=false,recorded=false}:{id:string;status:string;admin?:boolean;carried?:boolean;recorded?:boolean}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');const router=useRouter();
 const mode:Mode|null=admin?(status==='claimed'?'pickup':null):status==='claimed'?'collect':status==='picked_up'?(carried?'receive':'distribute'):status==='delivered'&&carried&&!recorded?'distribute':null;
 async function submit(form:FormData){setBusy(true);setError('');try{const r=mode==='pickup'?await adminCollect(id):mode==='collect'?await ngoCollect(id):mode==='receive'?await ngoConfirmReceived(id):await ngoDistribute(id,form);if(r.error)setError(r.error);else router.refresh();}catch{setError('Connection interrupted. Refresh to check the record before retrying.');}finally{setBusy(false);}}
 if(!mode)return null;const copy=COPY[mode];
 const input='mt-1 w-full rounded-xl border bg-white p-3 text-slate-900 dark:bg-slate-800 dark:text-white';
 return <form action={submit} className="my-5 space-y-4 rounded-2xl border border-green-700/25 bg-green-50 p-5 dark:bg-green-950/25"><h2 className="text-xl font-bold">{copy.title}</h2><p className="text-sm leading-6">{copy.text}</p><fieldset disabled={busy} className="space-y-4">{mode==='distribute'&&<><label className="block text-sm">Servings distributed<input className={input} name="servings" type="number" min="1" step="1" required/></label><label className="block text-sm">People reached<input className={input} name="people" type="number" min="1" step="1" required/></label><label className="block text-sm">Distribution area<input className={input} name="area" maxLength={300} required placeholder="Area or centre, without recipient names"/></label><label className="block text-sm">Note (optional)<textarea className={input} name="note" maxLength={2000}/></label><label className="flex items-start gap-3 text-sm"><input type="checkbox" required className="mt-1"/>I confirm this food was distributed and these are the actual reported counts.</label></>}<button disabled={busy} className="w-full rounded-xl bg-green-800 px-5 py-4 font-bold text-white disabled:opacity-50">{busy?'Saving…':copy.button}</button></fieldset>{error&&<p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}</form>;
}
