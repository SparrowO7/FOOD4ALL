import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import ImpactCards from '@/components/ImpactCards';
import type { ImpactSummary } from '@/types/database';

export const metadata: Metadata = {
  title: 'Our impact',
  description:
    'Meals rescued, NGOs served and kilograms of surplus food recorded on Food4All India — every handover counted.',
  alternates: { canonical: '/impact' },
  openGraph: {
    title: 'Our impact · Food4All India',
    description:
      'Meals rescued, NGOs served and kilograms of surplus food recorded on Food4All India — every handover counted.',
    url: '/impact',
  },
  twitter: {
    title: 'Our impact · Food4All India',
    description:
      'Meals rescued, NGOs served and kilograms of surplus food recorded on Food4All India — every handover counted.',
  },
};

export default async function ImpactPage() {
  let data: ImpactSummary | null = null;
  let err: string | null = null;
  try {
    const supabase = await createClient();
    // Aggregates only, via SECURITY DEFINER â€” real numbers for signed-out
    // visitors too. (impact_summary stays available for RLS-scoped, per-role slices.)
    const res = await supabase.rpc('public_impact').single();
    if (res.error) err = res.error.message;
    else data = res.data as ImpactSummary;
  } catch (e: unknown) { err = (e as Error).message; }
  const completed = Math.max(0, Number(data?.donations_completed ?? 0));
  const missed = Math.max(0, Number(data?.missed_expired ?? 0));
  const total = completed + missed;
  return <div className="space-y-10 pb-10 pt-8 sm:space-y-14 sm:pt-14">
    <header className="max-w-3xl">
      <span className="text-[10px] font-bold uppercase tracking-[.18em] text-green-800 dark:text-[#c5f46e]">03 / ACCOUNTABILITY</span>
      <h1 className="mt-5 text-5xl font-extrabold leading-[.95] tracking-[-.055em] text-[#18301d] dark:text-[#f2f5e8] sm:text-7xl">Every handover.<br/><span className="text-[#5b7541] dark:text-[#c5f46e]">On the record.</span></h1>
      <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 dark:text-[#bdcbb5]">Every number here is a recorded handover. We show the ones we missed too.</p>
    </header>
    {err && <p role="status" className="rounded-xl border border-amber-500/30 bg-amber-50 p-5 text-sm text-amber-900 dark:bg-amber-950/20 dark:text-amber-200">Impact records are temporarily unavailable. Please try again shortly.</p>}
    {data ? <>
      <ImpactCards data={data}/>
      <section aria-label="Completed and expired batch outcomes" className="py-2">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><h2 className="text-2xl font-bold tracking-tight sm:text-3xl">The full picture.</h2><span className="text-xs text-slate-600 dark:text-[#b7c8ae]">Completed and expired batches</span></div>
        {total>0 ? <div role="img" aria-label={`${completed} completed batches; ${missed} expired or missed batches`} className="flex h-5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10"><div className="bg-[#5b7541] dark:bg-[#c5f46e]" style={{width:`${completed/total*100}%`}}/><div className="bg-[#e8921b]" style={{width:`${missed/total*100}%`}}/></div> : <div className="rounded-lg border border-dashed border-[#78906150] p-5 text-sm">No completed or expired batches recorded yet.</div>}
        <div className="mt-5 flex flex-wrap justify-between gap-4 text-sm"><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-[#5b7541] dark:bg-[#c5f46e]"/>Completed <strong className="ml-2">{completed.toLocaleString('en-IN')}</strong></span><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-[#e8921b]"/>Expired / missed <strong className="ml-2">{missed.toLocaleString('en-IN')}</strong></span></div>
      </section>
      <section className="grid gap-7 border-l-2 border-[#e8921b] bg-[#e8921b0a] p-6 sm:grid-cols-[1fr_auto] sm:p-9">
        <div><span className="text-[10px] font-bold uppercase tracking-[.16em] text-amber-800 dark:text-[#efc277]">THE MISSED HANDOVERS</span><h2 className="mb-4 mt-3 text-2xl font-bold tracking-tight sm:text-3xl">What we lost, and why we show it.</h2><p className="max-w-lg text-sm leading-7 text-slate-600 dark:text-[#bdcbb5]">Hiding missed pickups would make us look better and help no one.</p></div>
        <div className="self-center text-5xl font-bold tracking-tighter text-amber-800 dark:text-[#efc277]">{missed.toLocaleString('en-IN')}<span className="mt-2 block text-xs font-normal tracking-normal">Expired / missed</span></div>
      </section>
    </> : !err && <div className="border-y border-dashed border-[#78906150] py-10"><h2 className="font-bold">No impact data yet</h2><p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Recorded handovers will appear here when available.</p></div>}
  </div>;
}
