import type { Metadata } from 'next';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { signedMediaUrlMap } from '@/lib/media';
import StatusBadge from '@/components/StatusBadge';
import FoodTypeBadge from '@/components/FoodTypeBadge';
import type { Donation } from '@/types/database';

export const metadata: Metadata = {
  title: 'Good food, ready to share',
  description:
    'Surplus vegetarian food currently listed on Food4All India, with freshness windows and collection details for verified NGOs.',
  alternates: { canonical: '/donations' },
  openGraph: {
    title: 'Good food, ready to share · Food4All India',
    description:
      'Surplus vegetarian food currently listed on Food4All India, with freshness windows and collection details for verified NGOs.',
    url: '/donations',
  },
  twitter: {
    title: 'Good food, ready to share · Food4All India',
    description:
      'Surplus vegetarian food currently listed on Food4All India, with freshness windows and collection details for verified NGOs.',
  },
};

export default async function DonationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; food_type?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  let q = supabase.from('donations_public').select('*').neq('food_type','nonveg').order('created_at', { ascending: false }).limit(50);
  if (params.status) q = q.eq('status', params.status);
  if (params.food_type) q = q.eq('food_type', params.food_type);
  const { data, error } = user ? await q : { data: null, error: null };

  // One batched call for the whole page rather than a signed URL per card.
  const rows = (data ?? []) as Donation[];
  const photoUrls = await signedMediaUrlMap(supabase, 'donation', rows.map((d) => d.photo_url));

  const activeFilter = params.status ?? params.food_type ?? '';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight dark:text-white">Good food, ready to share.</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Vegetarian food only. Explore available food and help it reach your community.</p>
        </div>
        <Link href="/donations/new" className="rounded-full bg-brand-600 px-6 py-3 text-sm font-extrabold text-white shadow-soft hover:bg-brand-700">
          + New donation
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { label: 'All', href: '/donations', active: !activeFilter },
          { label: 'Available', href: '/donations?status=available', active: params.status === 'available' },
          { label: 'Claimed', href: '/donations?status=claimed', active: params.status === 'claimed' },
          { label: 'Pickup scheduled', href: '/donations?status=pickup_scheduled', active: params.status === 'pickup_scheduled' },
          { label: 'Veg', href: '/donations?food_type=veg', active: params.food_type === 'veg' },
        ].map((f) => (
          <Link
            key={f.href}
            href={f.href}
            className={`rounded-full border px-4 py-2 text-sm font-bold shadow-soft ${f.active ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900' : 'bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'}`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {!user && <div className="rounded-2xl border border-[#dce2cf] bg-[#e9edde] p-8 text-[#29412e]"><p className="text-lg font-semibold">A little connection goes a long way.</p><p className="mt-2 max-w-lg text-sm leading-7">Sign in to see donation listings. Pickup details are shared only with the people coordinating each handover.</p><Link href="/auth/login" className="mt-5 inline-flex rounded-lg bg-[#294b35] px-5 py-3 text-sm font-semibold text-white">Sign in to find food â†’</Link></div>}
      {error && <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">We couldnâ€™t load the food listings. Please refresh and try again.</p>}
      {user && !data?.length && !error && (
        <div className="rounded-[20px] border border-dashed bg-white p-10 text-center shadow-soft dark:border-white/15 dark:bg-slate-900/60">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900">ðŸ±</div>
          <p className="mt-3 font-bold dark:text-white">No donations yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400">Nothing matches this view yet. Try another filter, or share food with your community.</p>
          <Link href="/donations/new" className="mt-4 inline-flex rounded-full bg-brand-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-brand-700">Create donation</Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((d) => (
          <Link key={d.id} href={`/donations/${d.id}`} className="group relative overflow-hidden rounded-[20px] border bg-white p-5 shadow-soft transition hover:shadow-card dark:border-white/10 dark:bg-slate-900/60">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-600 to-emerald-600 opacity-80" />
            {/* A food photo is the fastest signal on a listing page, so it goes
                above the text. Signed server-side; absent if the viewer may not
                see this bucket object. */}
            {photoUrls.get(d.photo_url ?? '') && (
              <div className="-mx-5 -mt-5 mb-4 h-40 overflow-hidden bg-slate-100 dark:bg-slate-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrls.get(d.photo_url ?? '')} alt={`Photo of ${d.title}`} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" />
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <FoodTypeBadge type={d.food_type as never} />
              <StatusBadge status={d.status as never} />
            </div>
            <h3 className="mt-3 line-clamp-1 font-display font-extrabold leading-tight group-hover:text-brand-700 dark:text-white dark:group-hover:text-brand-300">{d.title}</h3>
            <p className="line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{d.description ?? d.quantity_desc}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
              {d.servings_estimate ? <span className="rounded-full border bg-slate-50 px-2.5 py-1 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">{d.servings_estimate} servings</span> : null}
              <span className="rounded-full border bg-white px-2.5 py-1 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">{new Date(d.best_before).toLocaleString()}</span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              {(d as unknown as { address_revealed?: boolean }).address_revealed ? <span className="line-clamp-1">{d.pickup_address}</span> : 'Approx. location only (claim to reveal)'}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
