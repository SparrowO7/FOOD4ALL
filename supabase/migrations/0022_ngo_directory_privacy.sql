-- ============================================================================
-- Food4All — 0022_ngo_directory_privacy.sql
--
-- Closes the one access-control gap left by 0015.
--
-- THE PROBLEM
--   ngos_select (0002_rls.sql:44) was written as
--
--     for select using (verification_status = 'verified' or id = auth.uid()
--                       or public.is_admin())
--
--   with no `to authenticated` clause. A policy without a role clause applies
--   to PUBLIC, and its first branch does not mention auth.uid() — so
--   `verification_status = 'verified'` is true for a caller who never signed
--   in. Supabase's default grants leave SELECT on public.ngos available to the
--   `anon` role, and the publishable key is, by design, in the website's
--   JavaScript bundle. Anyone could therefore read the whole partner
--   directory:
--
--     GET /rest/v1/ngos?select=*     (apikey = the publishable key)
--
--   returning org_name, contact_person, contact_phone, address, lat, lng and
--   registration_no for every verified NGO. Verified against the live project
--   on 2026-12-03: one row, all of those columns populated.
--
--   These are small organisations; contact_phone is usually a personal mobile
--   and the coordinates are often someone's home. A published list of "this
--   address receives food donations on a schedule" is also exactly what a
--   targeted scam call needs to sound credible.
--
--   0015 fixed the same shape of hole on donations_select and
--   volunteers_select. ngos_select was missed.
--
-- THE FIX
--   The volunteers_select pattern from 0015: own row, or admin. Not merely
--   `to authenticated` — signing up takes seconds, so an authenticated-only
--   directory is barely narrower than a public one, and nothing needs it.
--
--   Checked before narrowing it — every read of this table in either client is
--   already own-row or admin-only:
--     website  src/app/dashboard/page.tsx  own verification_status; admin sees pending
--     website  src/app/profile/page.tsx    own row
--     mobile   src/AdminPanel.tsx          admin review queue
--     mobile   src/main.tsx                own row
--   No NGO picker exists: an NGO claims a donation itself through
--   transition_donation(), so a donor never browses organisations.
--
--   The two places an NGO's name legitimately reaches someone else both read
--   past RLS already and are unaffected:
--     public_trace_distribution()  SECURITY DEFINER — returns ngos.org_name only
--     surplus_food_register        security_invoker = false, owner-executed
--
--   If a public partner directory is ever wanted, do not loosen this policy.
--   Add a view that selects org_name and city alone and grant that, so the
--   phone number and address stay behind the participant check.
-- ============================================================================
begin;

drop policy if exists ngos_select on public.ngos;
create policy ngos_select on public.ngos for select to authenticated
using (id = auth.uid() or public.is_admin());

comment on table public.ngos is
  'Partner organisations. Readable only by the organisation itself and admins (0022): contact_person, contact_phone, address and coordinates are personal data of a small organisation, not a public directory. Names reach the public only through public_trace_distribution() and the participant-scoped surplus_food_register.';

commit;

-- Verify with the publishable key, signed out — expect [] rather than rows:
--   curl -s "$SUPABASE_URL/rest/v1/ngos?select=*" -H "apikey: $ANON_KEY"
-- And signed in as a donor — also expect []. As that NGO — expect its own row.
