import {PGlite} from '@electric-sql/pglite';import {readFileSync,readdirSync} from 'node:fs';import assert from 'node:assert/strict';
const db=new PGlite();await db.exec(`create role anon;create role authenticated; create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,raw_user_meta_data jsonb default '{}');create function auth.uid()returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema public,auth to anon,authenticated;alter default privileges in schema public grant all on tables to anon,authenticated;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,metadata jsonb);alter table storage.objects enable row level security;create function storage.foldername(text)returns text[] language sql immutable as $$select (string_to_array($1,'/'))[1:array_length(string_to_array($1,'/'),1)-1]$$;grant usage on schema storage to authenticated;grant all on storage.objects to authenticated;`);
for(const file of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort())await db.exec(readFileSync('supabase/migrations/'+file,'utf8').replace('create extension if not exists pgcrypto;',''));
const uid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
for(const[n,role]of[[1,'donor'],[2,'ngo'],[3,'ngo']])await db.query('insert into auth.users(id,raw_user_meta_data)values($1,$2)',[uid(n),JSON.stringify({role,full_name:role})]);await db.exec("update ngos set verification_status='verified'");
async function as(n,sql,args=[]){await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[n?uid(n):'']);await db.exec(n?'set role authenticated':'set role anon');return db.query(sql,args);}
let passed=0;async function check(name,fn){await fn();console.log('PASS',name);passed++;}
async function make(n){const id=uid(n);await as(1,`insert into donations(id,donor_id,title,food_type,is_cooked,quantity_desc,best_before,pickup_address,pickup_lat,pickup_lng,pickup_window_start,pickup_window_end,not_previously_served,vegetarian_confirmed)values($1,$2,'Packed batch','veg',false,'20 packs',now()+interval '3 hour','Lawn',1,1,now(),now()+interval '2 hour',true,true)`,[id,uid(1)]);await as(1,"select transition_donation($1,'available')",[id]);await as(2,"select transition_donation($1,'claimed')",[id]);return id;}
// Pilot flow: lawn gives food -> Food4All owner (admin) carries it -> NGO receives -> NGO distributes.
for(const[n,role]of[[4,'donor'],[5,'donor']])await db.query('insert into auth.users(id,raw_user_meta_data)values($1,$2)',[uid(n),JSON.stringify({role,full_name:role})]);
async function owner(sql,args=[]){await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub','',false)");return db.query(sql,args);}
await owner("update profiles set role='admin' where id=$1",[uid(4)]);
const status=async id=>(await owner('select status from donations where id=$1',[id])).rows[0].status;
const notes=async(n,id)=>(await as(n,'select status from notifications where donation_id=$1',[id])).rows.map(r=>r.status);
const id=await make(300);
await check('owner is told when an NGO claims the food',async()=>assert.ok((await notes(4,id)).includes('claimed')));
await check('anonymous scan cannot record the pickup',()=>assert.rejects(()=>as(null,'select admin_collect($1)',[id])));
await check('lawn cannot record the owner pickup',()=>assert.rejects(()=>as(1,'select admin_collect($1)',[id])));
await check('NGO cannot record the owner pickup',()=>assert.rejects(()=>as(2,'select admin_collect($1)',[id])));
await check('NGO cannot confirm receipt before pickup',()=>assert.rejects(()=>as(2,'select ngo_confirm_received($1)',[id])));
await check('owner records the pickup from the lawn',async()=>{await as(4,'select admin_collect($1)',[id]);assert.equal(await status(id),'picked_up');});
await check('pickup cannot be recorded twice',()=>assert.rejects(()=>as(4,'select admin_collect($1)',[id])));
await check('NGO cannot distribute before confirming receipt',()=>assert.rejects(()=>as(2,"select ngo_distribute($1,20,18,'Area',null)",[id]),/received/));
await check('different NGO cannot confirm receipt',()=>assert.rejects(()=>as(3,'select ngo_confirm_received($1)',[id])));
await check('owner cannot confirm receipt for the NGO',()=>assert.rejects(()=>as(4,'select ngo_confirm_received($1)',[id])));
await check('claiming NGO confirms receipt',async()=>{await as(2,'select ngo_confirm_received($1)',[id]);assert.equal(await status(id),'delivered');});
await check('receipt cannot be confirmed twice',()=>assert.rejects(()=>as(2,'select ngo_confirm_received($1)',[id])));
await check('different NGO cannot record distribution',()=>assert.rejects(()=>as(3,"select ngo_distribute($1,20,18,'Area',null)",[id])));
await check('claiming NGO records distribution',async()=>{await as(2,"select ngo_distribute($1,20,18,'Area',null)",[id]);assert.equal(await status(id),'completed');});
await check('distribution cannot be recorded twice',async()=>{await assert.rejects(()=>as(2,"select ngo_distribute($1,20,18,'Area',null)",[id]));assert.equal((await owner('select * from deliveries where donation_id=$1',[id])).rows.length,1);});
await check('each step is saved once, in order, with who did it and when',async()=>{
 const r=(await owner("select to_status,actor_role,created_at from donation_events where donation_id=$1 and to_status in('picked_up','delivered','completed') order by created_at",[id])).rows;
 assert.deepEqual(r.map(e=>[e.to_status,e.actor_role]),[['picked_up','admin'],['delivered','ngo'],['completed','ngo']]);
 assert.ok(r.every(e=>e.created_at)&&r[0].created_at<=r[1].created_at&&r[1].created_at<=r[2].created_at);});
await check('owner and lawn are both told once about the distribution',async()=>{for(const n of[4,1])assert.equal((await notes(n,id)).filter(s=>s==='completed').length,1);});
await check('NGO is not notified about its own action',async()=>assert.ok(!(await notes(2,id)).includes('completed')));
await check('unrelated lawn and NGO get no notification',async()=>{for(const n of[5,3])assert.equal((await notes(n,id)).length,0);});
const direct=await make(301);
await check('NGO self-collection still works without the receipt step',async()=>{await as(2,'select ngo_collect($1)',[direct]);await assert.rejects(()=>as(2,'select ngo_confirm_received($1)',[direct]));await as(2,"select ngo_distribute($1,5,5,'Area',null)",[direct]);assert.equal(await status(direct),'completed');});
const late=await make(302);await owner("update donations set best_before=now()-interval '1 minute' where id=$1",[late]);
await check('expired food cannot be picked up by the owner',()=>assert.rejects(()=>as(4,'select admin_collect($1)',[late])));
const stale=await make(303);await as(4,'select admin_collect($1)',[stale]);await owner("update donations set best_before=now()-interval '1 minute' where id=$1",[stale]);
await check('food that expired on the way cannot be received',()=>assert.rejects(()=>as(2,'select ngo_confirm_received($1)',[stale])));
await db.close();console.log(`${passed} carried delivery checks passed.`);
