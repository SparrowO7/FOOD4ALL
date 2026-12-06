-- ============================================================================
-- Food4All — 0023_least_privilege.sql
--
-- Defense in depth found by a catalog audit on 2026-12-06. Nothing here closes
-- a hole that was exploitable that day; each item is the same SHAPE as the bug
-- 0022 fixed, waiting for one careless edit.
--
-- 1. NINE POLICIES STILL APPLIED TO PUBLIC.
--    A policy without `to <role>` binds every role, anon included. Today each
--    of these depends on auth.uid(), which is null for a stranger, so they
--    deny. ngos_select had the same shape and leaked contact details the moment
--    one branch stopped mentioning auth.uid(). ALTER POLICY ... TO keeps each
--    expression exactly as it is and only narrows who it applies to.
--
-- 2. anon HELD INSERT/UPDATE/DELETE/TRUNCATE ON NINE TABLES AND VIEWS.
--    Supabase's default grants. RLS stops the first three; TRUNCATE is not
--    subject to RLS at all. Nothing anonymous ever writes — signup inserts the
--    profile through the SECURITY DEFINER trigger handle_new_user() — so anon
--    keeps SELECT and loses the rest. TRUNCATE also comes off authenticated:
--    no client path issues it, and it is the one write RLS cannot police.
--
-- 3. app_role(uuid) WAS CALLABLE BY ANYONE.
--    Given a user id it returns that user's role, i.e. "is this account an
--    admin". Policies and RPCs that call it run as authenticated or as the
--    function owner, so the grant moves to authenticated and service_role.
--
-- 4. PHOTO COLUMNS MAY HOLD ONLY OBJECT PATHS.
--    An external URL in photo_url is fetched by every viewer's browser, which
--    hands the URL's owner the IP of each NGO and admin who opens the donation.
--    Both clients now refuse to render one; this makes the database refuse to
--    store one. Checked first: zero such rows existed, so the constraints are
--    created fully validated.
-- ============================================================================
begin;

-- 1 -------------------------------------------------------------------------
alter policy deliveries_select              on public.deliveries      to authenticated;
alter policy events_select                  on public.donation_events to authenticated;
alter policy donations_delete_owner_draft   on public.donations       to authenticated;
alter policy donations_update_owner_draft   on public.donations       to authenticated;
alter policy ngos_update_own_or_admin       on public.ngos            to authenticated;
alter policy profiles_select_self_or_admin  on public.profiles        to authenticated;
alter policy profiles_update_self_or_admin  on public.profiles        to authenticated;
alter policy volunteers_insert_self         on public.volunteers      to authenticated;
alter policy volunteers_update_own_or_admin on public.volunteers      to authenticated;

-- 2 -------------------------------------------------------------------------
revoke insert, update, delete, truncate on all tables in schema public from anon;
revoke truncate on all tables in schema public from authenticated;
alter default privileges in schema public revoke insert, update, delete, truncate on tables from anon;
alter default privileges in schema public revoke truncate on tables from authenticated;

-- 3 -------------------------------------------------------------------------
revoke all on function public.app_role(uuid) from public, anon;
grant execute on function public.app_role(uuid) to authenticated, service_role;

-- 4 -------------------------------------------------------------------------
alter table public.donations drop constraint if exists donations_photo_is_object_path;
alter table public.donations add constraint donations_photo_is_object_path
  check (photo_url is null or photo_url !~* '^[a-z][a-z0-9+.-]*:');
alter table public.deliveries drop constraint if exists deliveries_proof_is_object_path;
alter table public.deliveries add constraint deliveries_proof_is_object_path
  check (proof_photo_url is null or proof_photo_url !~* '^[a-z][a-z0-9+.-]*:');

commit;
