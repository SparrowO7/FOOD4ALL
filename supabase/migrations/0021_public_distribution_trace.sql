begin;
-- A printed QR can disclose the reported outcome of ONE completed batch.
-- Keep private delivery rows, photos, notes and recipient identities behind RLS.
create or replace function public.public_trace_distribution(p_id uuid)
returns table (
  servings_delivered integer,
  people_reached integer,
  distribution_area text,
  delivered_at timestamptz,
  ngo_name text
)
language sql stable security definer
set search_path = public, pg_temp
as $$
  select r.servings_delivered, r.people_reached, r.distribution_area,
         r.delivered_at, n.org_name
  from public.deliveries r
  join public.donations d on d.id = r.donation_id
  join public.ngos n on n.id = r.ngo_id
  where d.id = p_id and d.status = 'completed'
    and r.ngo_id = d.claimed_by_ngo;
$$;
revoke all on function public.public_trace_distribution(uuid) from public;
grant execute on function public.public_trace_distribution(uuid) to anon, authenticated;
commit;
