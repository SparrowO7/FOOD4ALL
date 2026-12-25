-- Carried delivery: the Food4All admin collects from the lawn and carries the
-- food to the claiming NGO. The NGO confirms receipt, then records distribution.
-- A donation is "carried" when its latest picked_up event was made by an admin.
-- The direct route from 0019 (NGO collects by itself) keeps working unchanged.

create or replace function public.is_carried_donation(p_id uuid) returns boolean
language sql stable security definer set search_path=public,pg_temp as $$
  select coalesce((
    select e.actor_role::text='admin' from public.donation_events e
    where e.donation_id=p_id and e.to_status='picked_up'
    order by e.created_at desc, e.id desc limit 1
  ),false);
$$;
-- Internal helper: only the security-definer functions below call it.
revoke all on function public.is_carried_donation(uuid) from public,anon,authenticated;

create or replace function public.admin_collect(p_id uuid) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare d public.donations;u uuid:=auth.uid();
begin
 if u is null or public.app_role(u) is distinct from 'admin' then raise exception 'Only the Food4All team may record this pickup';end if;
 select * into d from public.donations where id=p_id for update;
 if not found then raise exception 'Donation not found';end if;
 if d.status<>'claimed' or d.claimed_by_ngo is null or d.assigned_volunteer is not null then raise exception 'Only a claimed donation without a volunteer can be picked up by the Food4All team';end if;
 if d.best_before<=now() or d.pickup_window_end<=now() then raise exception 'The safe pickup time has passed. Do not collect this food';end if;
 update public.donations set status='picked_up' where id=p_id;
 insert into public.donation_events(donation_id,from_status,to_status,actor_id,actor_role,note)
 values(p_id,'claimed','picked_up',u,'admin','Food4All team collected the food from the donor.');
end;$$;

create or replace function public.ngo_confirm_received(p_id uuid) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare d public.donations;u uuid:=auth.uid();
begin
 select * into d from public.donations where id=p_id for update;
 if u is null or not found or d.claimed_by_ngo is distinct from u or public.app_role(u) is distinct from 'ngo' then raise exception 'Only the claiming NGO may confirm receipt';end if;
 if not exists(select 1 from public.ngos where id=u and verification_status='verified') then raise exception 'NGO verification is required';end if;
 if d.status<>'picked_up' or d.assigned_volunteer is not null or not public.is_carried_donation(p_id) then raise exception 'Receipt can only be confirmed once, after the Food4All team has picked up the food';end if;
 if d.best_before<=now() then raise exception 'The use-before time has passed. Do not accept this food';end if;
 update public.donations set status='delivered' where id=p_id;
 insert into public.donation_events(donation_id,from_status,to_status,actor_id,actor_role,note)
 values(p_id,'picked_up','delivered',u,'ngo','NGO confirmed that it received the food.');
end;$$;

create or replace function public.ngo_distribute(p_id uuid,p_servings integer,p_people integer,p_area text,p_note text default null) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare d public.donations;u uuid:=auth.uid();carried boolean;
begin
 select * into d from public.donations where id=p_id for update;
 if u is null or not found or d.claimed_by_ngo is distinct from u or public.app_role(u) is distinct from 'ngo' then raise exception 'Only the claiming NGO may record distribution';end if;
 if not exists(select 1 from public.ngos where id=u and verification_status='verified') then raise exception 'NGO verification is required';end if;
 carried:=public.is_carried_donation(p_id);
 if carried and d.status='picked_up' then raise exception 'Confirm that you received the food first';end if;
 if d.assigned_volunteer is not null
    or (carried and (d.status<>'delivered' or exists(select 1 from public.deliveries where donation_id=p_id)))
    or (not carried and d.status<>'picked_up')
 then raise exception 'Record direct NGO collection first; distribution can only be recorded once';end if;
 if d.best_before<=now() then raise exception 'The use-before time has passed. Do not distribute this batch through this flow';end if;
 if p_servings is null or p_people is null or p_servings<=0 or p_people<=0 or coalesce(btrim(p_area),'')='' or length(p_area)>300 or length(coalesce(p_note,''))>2000 then raise exception 'Enter positive servings, people reached, and a distribution area';end if;
 if not carried then
  update public.donations set status='delivered' where id=p_id;
 end if;
 insert into public.deliveries(donation_id,ngo_id,volunteer_id,servings_delivered,people_reached,distribution_area,recipient_note)
 values(p_id,u,null,p_servings,p_people,btrim(p_area),nullif(btrim(p_note),''));
 if not carried then
  insert into public.donation_events(donation_id,from_status,to_status,actor_id,actor_role,note)
  values(p_id,'picked_up','delivered',u,'ngo','Distribution recorded by the receiving NGO.');
 end if;
 update public.donations set status='completed' where id=p_id;
 insert into public.donation_events(donation_id,from_status,to_status,actor_id,actor_role,note)
 values(p_id,'delivered','completed',u,'ngo','NGO confirmed distribution. Counts are NGO-reported.');
end;$$;

revoke all on function public.admin_collect(uuid) from public,anon;
revoke all on function public.ngo_confirm_received(uuid) from public,anon;
revoke all on function public.ngo_distribute(uuid,integer,integer,text,text) from public,anon;
grant execute on function public.admin_collect(uuid) to authenticated;
grant execute on function public.ngo_confirm_received(uuid) to authenticated;
grant execute on function public.ngo_distribute(uuid,integer,integer,text,text) to authenticated;

-- Owner notification: every admin is now told about each step, along with the
-- donor, NGO and volunteer. The person who made the change is still skipped.
create or replace function public.notify_donation_participants() returns trigger
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 insert into public.notifications(user_id,donation_id,status)
 select r.recipient,new.donation_id,new.to_status
 from (
  select unnest(array[d.donor_id,d.claimed_by_ngo,d.assigned_volunteer]) as recipient
  from public.donations d where d.id=new.donation_id
  union
  select p.id from public.profiles p where p.role::text='admin'
 ) r
 where r.recipient is not null and r.recipient is distinct from new.actor_id;
 return new;
end;$$;
revoke all on function public.notify_donation_participants() from public,anon,authenticated;
