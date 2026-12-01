# Food4All — Master Plan

**From today to submission. One document, start to end.**

Written 10 October 2026 · supersedes `Food4All_Pilot_Plan.md` (which it absorbs)

---

## Part 0 — How to read this

Every claim in this document carries a verification mark. This matters because a plan
that mixes "this works" with "this should work" is how a project ends up surprised.

| Mark | Meaning |
|---|---|
| ✅ | Verified today by reading the file or running the command. The evidence is named. |
| ⚠️ | Written but **not executed**. Code exists; nothing has run it. |
| ⬜ | Not started. |
| 🔒 | Blocked on something outside the codebase (a person, a document, a decision). |

Legal claims are quoted from primary text held locally:

- `_verify/surplus2019.txt` — Food Safety and Standards (Recovery and Distribution of
  Surplus Food) Regulations, 2019. F. No. REG/11/27/Surplus Food/FSSAI-2017, notified
  26 July 2019; FBO compliance mandatory from 1 July 2020.
- `.research/fss_act_2006.txt` — Food Safety and Standards Act, 2006 (34 of 2006).

Nothing in the legal sections is paraphrased from a summary or a search result.

---

## Part 1 — Where the project actually stands

### 1.1 Code inventory ✅

Verified by directory listing on 10 October 2026.

| Area | Count | Detail |
|---|---|---|
| Migrations | 14 files | `0001`–`0007`, then `0009`, `0010a`, `0010b`, `0011`–`0014`. **No `0008`** — reserved for `pilot_config`, deliberately deferred until the NGO interview so its defaults are real values rather than invented ones. |
| Routes | 14 | `/`, `/dashboard`, `/donations`, `/donations/new`, `/donations/[id]`, `/donations/[id]/edit`, `/trace/[id]`, `/records`, `/impact`, `/profile`, `/auth/login`, `/auth/signup`, `/auth/signout`, `/api/geocode` |
| Components | 20 | Including the four added in the last two days: `FoodSafetyLabel`, `OutcomeAnnotation`, `RegisterTable`, plus a rewritten `DonationActions` |
| Tests | 1 harness | `scripts/e2e-test.mjs`, 14 steps, run by hand (`node scripts/e2e-test.mjs`). No test framework installed; no npm script wired for it. |
| Dependencies | 6 runtime | `@supabase/ssr`, `@supabase/supabase-js`, `leaflet`, `next`, `react`, `react-dom`. No chart library, no QR library, no markdown library. |

### 1.2 Verification status of the recent work ⚠️

This is the honest part. The last two days produced six migrations and four components.
**None of it has been executed.**

| Item | State |
|---|---|
| `npx tsc --noEmit` | ⚠️ Not run. Attempted ~10 times across three sessions; the tool sandbox refused the command every time. Reviewed by hand instead (props matched against each component's signature, `tsconfig` checked for `noUnusedLocals` — absent, so unused imports will not fail the build). |
| `npm run build` | ⚠️ Not run. |
| Migrations `0009`–`0014` | ⚠️ Written, never applied to Supabase. |
| `scripts/e2e-test.mjs` | ⚠️ Not re-run since `0008`-era schema. |

**Treat Part 3 as the gate.** No further feature work until those four lines are green.

### 1.3 One precise prediction about the test suite ✅

Verified by reading `scripts/e2e-test.mjs:226–232`.

Step 9 asserts that a signed-out visitor cannot read the exact pickup address:

```js
const { data: pub } = await anon
  .from('donations_public').select('id, pickup_address, address_revealed').eq('id', id).maybeSingle();
if (!pub) ok('completed donation not listed publicly', 'RLS hides non-available rows');
else if (pub.pickup_address === null) ok('address masked', …);
else bad('ADDRESS LEAKED to anonymous caller', …);
```

After `0012_pilot_surface.sql` revokes the `anon` grant, that query returns no row. `pub`
is null, the first branch fires, and the step **passes**.

It passes for the wrong reason. The assertion that the masking works becomes vacuous —
there is nothing left to mask because there is nothing to read. A green suite will no
longer be evidence about masking at all.

This is exactly the failure mode where a test suite quietly stops protecting you. Part 3
Step C replaces it.

Other steps, checked individually:

- Step 1 payload (`:129`, `:132`) sets `is_cooked: true` **and** `prepared_at`, so the new
  `cooked_requires_prepared_at` constraint is satisfied ✅
- `not_previously_served` is not set, but the column is `not null default false`, so the
  insert still succeeds. The donor attestation is enforced in the server action, not by the
  database ✅
- No step transitions to `cancelled`, so the new mandatory-reason rule is not triggered ✅
- The expiry step (`:314`–`:336`) goes through `admin_expire_stale_donations()`, which writes
  to `donation_events` directly and never calls the RPC, so it needs no reason ✅

Conclusion: the suite should still run green after `0009`–`0014`, with step 9 hollowed out.
That is a prediction from reading the code, not from running it.

### 1.4 Measured results that already exist ✅

From `paper/eval/results.txt` — 120,000 samples per city, seed `20261004`, IUGG mean Earth
radius 6 371 008.8 m. Reproducible with `python paper/eval/rounding_vs_laplace.py 120000`.

Displacement produced by rounding coordinates to two decimal places, Delhi:

| mechanism | min | p05 | median | mean | p95 | max | < 50 m |
|---|---|---|---|---|---|---|---|
| rounding (2 dp) | **1.0 m** | 130.8 | 415.1 | 399.5 | 628.5 | 737.9 | **0.72 %** |
| Laplace ε=ln4/200 m | 0.4 | 50.9 | 242.0 | 288.6 | 684.0 | 2097.1 | **4.84 %** |
| Laplace ε=ln4/500 m | 1.7 | 126.6 | 604.2 | 722.2 | 1722.3 | 5449.1 | 0.87 % |
| Laplace ε=ln4/1000 m | 1.2 | 257.4 | 1206.4 | 1441.1 | 3418.0 | 10893.2 | 0.22 % |

Two findings that survive across all four cities (Delhi, Mumbai, Bengaluru, Coimbatore):

1. **Rounding has no lower bound.** About **1 donation in 140** is published within 50 m of
   the true location. The minimum observed displacement is under a metre. Rounding is
   microspatial aggregation, not masking.
2. **Determinism is the worse defect.** Over 1 000 disclosures of one venue, rounding
   published **1** distinct point; the Laplace mechanism published **1 000**. A single stable
   point is a pseudonymous identifier for the venue.

Latitude dependence within India is minor: the 0.01° cell is 1 112 m north–south everywhere
and 976 m (Delhi) to 1 091 m (Coimbatore) east–west — a 6 % spread.

These numbers need no deployment, no users and no ethics approval. They are already the
strongest evidence the project holds.

### 1.5 Documents that exist ✅

| File | What it is |
|---|---|
| `paper/Food4All_Paper.md` + `.pdf` | 22-page draft, *"Rounding Is Not Masking"*. Status: draft v0.1 with open `[TODO-EVAL]` and `[CITE-CHECK]` markers. |
| `Food4All_Research_Dossier.md` + `.pdf` | Verified-source dossier. ~14 source verifications outstanding. |
| `Food4All_Pilot_Plan.md` | Approved 6 Oct. **Absorbed into this document.** |
| `Food4All_PI_Answers.md` | Placement interview answers, B1/B2 English. |
| `Food4All_Build_Notes.md`, `Food4All_Phase2_Architecture.md`, `HANDOFF.md`, `README.md` | Historical. Contain stale claims (see Part 12.3). |

---

## Part 2 — What this project claims

### 2.1 The pilot question

Not "we built an app". One question:

> **Can a surplus-food donation be completed safely from donor to beneficiary, and when it
> fails, why does it fail?**

### 2.2 The three defensible contributions

Each of these is defensible because it is either measured or quoted.

1. **Coordinate rounding does not mask location** — measured, Part 1.4. The practice is
   common; the measurement appears not to have been published.
2. **Workflow integrity belongs below the application** — a 9-state machine enforced by a
   `SECURITY DEFINER` RPC *and* a BEFORE UPDATE trigger. The RPC is a door; the trigger is a
   wall. An RLS `UPDATE` policy cannot express a transition constraint, because `USING` sees
   the old row and `WITH CHECK` sees the new one, never both.
3. **Indian food law dictates part of the schema** — Appendix A. Six schema requirements
   derive from quoted regulation text, not from product intuition.

### 2.3 What must never be claimed 🔒

> **Do not say "India's first app of this type."**

No Food Waste has operated a donor app since 2014. This was verified in earlier research. If
an interviewer or reviewer knows it, the claim costs more credibility than it ever buys.

The defensible form: *similar apps exist; they do not expose the platform's own disclosure
behaviour, do not keep the custody record below the application layer, and do not derive their
schema from the surplus-food regulations.*

---

## Part 3 — The gate: unblock before anything else

Nothing in Parts 4 onward should start until this part is green. Estimated: one to two days
of real work, mostly waiting on commands.

### Step A — Typecheck and build ⬜

```bash
cd "/c/Users/Harsh Tiwari/Documents/ChatGPT/Food4all" && npx tsc --noEmit && npm run build
```

Expected problem areas, in order of likelihood:

1. `src/app/records/page.tsx` and `src/app/trace/[id]/page.tsx` call `supabase.rpc()` on
   relations and functions that do not exist in the database yet. That is a **runtime**
   failure, not a compile one — the Supabase client is untyped (no `Database` generic in
   `src/lib/supabase/server.ts`), so TypeScript cannot catch it. Step B fixes it.
2. ESLint during `next build` may flag unused variables. `tsconfig.json` has no
   `noUnusedLocals`, so `tsc` will not, but Next's lint step might.
3. `FoodSafetyLabel` uses `window.print()` — it is marked `'use client'` ✅, so this is fine.

### Step B — Apply the migrations, in this exact order ⬜

Run each file separately in the Supabase SQL editor. **The order and the separation both
matter.**

| # | File | Note |
|---|---|---|
| 1 | `0009_compliance.sql` | Adds the Schedule-II fields and the `prepared_at` constraint as `NOT VALID`, then validates it only if no existing row violates it. Read the `NOTICE` output. |
| 2 | `0010a_rejected_enum.sql` | **Alone. Nothing else in the same run.** PostgreSQL allows `ALTER TYPE … ADD VALUE` in a transaction but forbids *using* the new value until that transaction commits. Combining this with `0010b` fails with `unsafe use of new value "rejected" of enum type donation_status`. |
| 3 | `0010b_rejected_transitions.sql` | Drops the 4-argument `transition_donation` and creates the 5-argument form. Adding a parameter via `CREATE OR REPLACE` would leave two overloads and make PostgREST ambiguous. |
| 4 | `0011_outcomes.sql` | Post-hoc annotation + `donation_outcomes` view. |
| 5 | `0012_pilot_surface.sql` | Revokes `anon` on `donations_public`. |
| 6 | `0013_public_trace.sql` | **Run immediately after 5.** Between the two, `/trace/[id]` is broken for logged-out visitors. |
| 7 | `0014_surplus_register.sql` | The Schedule-II register view. |

Verification queries, after all seven:

```sql
-- exactly one transition_donation, with 5 arguments
select proname, pronargs from pg_proc where proname = 'transition_donation';

-- 'rejected' is in the enum
select unnest(enum_range(null::donation_status));

-- anon lost the board
select grantee, privilege_type from information_schema.role_table_grants
where table_name = 'donations_public';

-- the constraint exists and is validated
select conname, convalidated from pg_constraint
where conname = 'cooked_requires_prepared_at';

-- any cooked donation still missing a preparation time
select id, title from public.donations where is_cooked and prepared_at is null;
```

### Step C — Repair and extend the test suite ⬜

First re-run it:

```bash
cd "/c/Users/Harsh Tiwari/Documents/ChatGPT/Food4all" && node scripts/e2e-test.mjs
```

Then fix step 9, which Part 1.3 shows has gone vacuous. It must assert the **mechanism**, not
the absence of data:

- anon calling `public_trace(<published id>)` returns exactly one row, and its
  `pickup_address` is `null` and `address_revealed` is `false`
- anon calling `public_trace(<draft id>)` returns **zero** rows
- anon selecting from `donations_public` is denied
- a signed-in NGO that has claimed the donation gets `address_revealed = true`

New steps to add, one per thing `0009`–`0014` introduced:

| New test | Asserts |
|---|---|
| Insert cooked donation with `prepared_at: null` | Rejected by the database, not only by the form |
| `picked_up → rejected` with `p_reason => 'food_unsafe'` | Succeeds |
| `picked_up → rejected` with `p_reason => null` | Rejected |
| `rejected → completed` | Rejected by the trigger |
| Direct `UPDATE donations SET status='completed'` on a rejected row | Rejected — proves the **trigger**, not just the RPC |
| `draft → cancelled` with no reason | **Succeeds** (the deliberate exemption) |
| `available → cancelled` with no reason | Rejected |
| `annotate_outcome` twice on one donation | Second call rejected (write-once) |
| `annotate_outcome` on a `completed` donation | Rejected |
| `surplus_food_register` as the donor | Returns that donor's rows only |

Wire it into `package.json` so it stops being a command nobody remembers:

```json
"scripts": { "test:e2e": "node scripts/e2e-test.mjs" }
```

### Step D — Two security fixes already identified, still unapplied ⬜

Both were found by auditing the migrations against PostgreSQL's own documentation. Neither is
a demonstrated exploit; both are one-line hardening.

**D1 — `search_path` omits `pg_temp`.** `0001`, `0002`, `0005` and `0007` declare
`security definer set search_path = public`. PostgreSQL searches `pg_temp` **first** by
default, and any role can create objects there. A `SECURITY DEFINER` function with an explicit
`search_path` that omits `pg_temp` can therefore have a call resolved to an attacker-created
temporary object.

Fix: `set search_path = public, pg_temp` on every `SECURITY DEFINER` function. `0010b` and
`0013` already use the corrected form ✅. The others need a migration — call it
`0015_search_path.sql`.

Affected functions to enumerate first:

```sql
select p.proname, p.proconfig
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prosecdef
order by p.proname;
```

**D2 — the `auth.uid() is null` trusted-context convention.** `0007_privilege_guards.sql`
treats a null `auth.uid()` as "the system is doing this, allow it". That rests on an
invariant nobody wrote down and nothing enforces: *no anon-reachable `SECURITY DEFINER`
function may write to a guarded table.* Because such functions bypass RLS, and because
PostgreSQL grants `EXECUTE` to `PUBLIC` on new functions by default, a future violation
would make the guard **fail open** — silently.

Fix: replace the null test with an explicit role check, and
`revoke execute on function … from public` on everything that does not need it.

> Do not bundle D1 and D2 with the pilot migrations. They touch the privilege guards, and a
> mistake there is worse than the hazard they close. Separate migration, separate test run.

---

## Part 4 — Phase 0a: find an NGO 🔒

**3–4 weeks. Calendar-bound, so start it on day one and let Part 6 run in parallel.**

No partner is identified yet. This is the longest-lead item in the whole plan and the one
thing no amount of coding shortens.

### 4.1 Where to look, in priority order

1. **College NSS / NCC / Rotaract unit.** Warmest introduction available, and such units often
   already run food drives. Ask the faculty coordinator first.
2. **NGO Darpan** (NITI Aayog's NGO portal). Filter by city and by a food or nutrition sector.
   It surfaces registration numbers up front, which feeds the verification checklist directly.
3. **Established food-rescue groups operating in your city.** Robin Hood Army and Feeding India
   run as local volunteer units and are used to this conversation. Check whether either has a
   presence where you are before assuming it does.
4. **Temple, gurudwara and mosque kitchens; community langars.** They already distribute cooked
   food daily at scale and already handle the hygiene questions.
5. **Local FSSAI-registered shelters and orphanages.** Smaller volume, but far easier to get a
   signed operating procedure from.

Contact 12–15. Expect 2–3 replies and 1 yes. Build the shortlist as a spreadsheet before
sending anything, with columns for organisation, contact route, date contacted, reply, and
registration number if known.

### 4.2 First contact

Do not open with the app. Open with a question, and ask for 30 minutes.

> Namaste, I'm Harsh — final-year Computer Science student at &lt;college&gt;. I'm researching
> how surplus cooked food actually moves from restaurants to organisations like yours, and
> where that process breaks.
>
> I'm not selling anything and I'm not asking for money. I'd like 30 minutes to understand how
> your food collection works today. If what I'm building turns out to be useful to you, I'd
> like to record a few of your existing collections to see whether it helps — without changing
> anything about how you work.
>
> Would a call or a visit this week be possible?

Three deliberate choices: it asks for information rather than adoption, it promises not to
disturb their process (which is what shadow mode actually delivers — Part 8.1), and it leaves
them an exit at every step.

### 4.3 The workflow interview — question bank

The system must come out of the NGO's working, not out of imagination. Record answers verbatim.
Each one maps to a configuration field or an SOP line.

**Food acceptance**

| Question | Maps to |
|---|---|
| Which surplus food do you accept? | `accepted_food_types` |
| How long after cooking is cooked food still acceptable to you? | `max_food_age_hours` |
| Which food do you refuse outright? | SOP "not accepted" list |
| How do you handle veg vs non-veg? | Confirms whether the existing `food_type` enum suffices |
| What is the minimum quantity worth a trip? | `min_servings` |
| Does food need to be packed before pickup? | SOP; Schedule-I 1(2) |
| How much advance notice do you need? | `min_notice_minutes` — **required by Schedule-I 1(5)** |

**Logistics**

| Question | Maps to |
|---|---|
| Who collects the food today? | Decides whether a volunteer model is even right |
| What happens when nobody is available? | Failure taxonomy (Part 9.2) |
| What pickup radius can you cover? | `service_radius_km` |
| How many donations can you handle in a day? | `daily_capacity` |
| Do you accept donations at night? | `operating_start` / `operating_end` |

**Safety**

| Question | Maps to |
|---|---|
| How do you record preparation time today? | Confirms the `prepared_at` constraint matters in practice |
| How do you track use-by information? | `best_before` semantics |
| What do you transport food in? | reg 5(2) facilities; `ngos.transport_notes` |
| What is your process when food must be refused? | The `rejected` state |
| Do your volunteers get hygiene training? | Schedule-I 2(11); `volunteers.hygiene_training_at` |
| **Do you measure food temperature? If so, how?** | Schedule-II(9) — decides whether that field is realistic |

That last question carries more weight than it looks. If the NGO does not and cannot measure
temperature, making the field mandatory manufactures data. The column is nullable for exactly
this reason, and the register reports coverage instead of asserting compliance.

### 4.4 Exit gate

One NGO has agreed to a workflow interview and the interview has happened. Until then, Phase
0b cannot start — and nothing in Part 6 is blocked by it.

---

## Part 5 — Phase 0b: the operating procedure 🔒

**1–2 weeks after the interview.**

This document comes before the code. It is also the artefact that makes the project credible
in a viva, because it proves the system came from a real operation rather than a guess.

```text
FOOD4ALL PILOT — STANDARD OPERATING PROCEDURE  v1

CITY:
PARTNER NGO:
NGO FSSAI REGISTRATION / LICENCE NO:
SERVICE AREA / RADIUS:
OPERATING HOURS:
DAILY CAPACITY (donations):

ACCEPTED FOOD
  - ...
NOT ACCEPTED
  - Food already served to customers   [reg 2(1)(d): not "surplus food"]
  - Food past its use-by               [reg 5(3)]
  - Visibly spoiled food
  - ...

MINIMUM ADVANCE NOTICE:        ___ minutes   [Sch-I 1(5)]
MAXIMUM FOOD AGE AT PICKUP:    ___ hours
MINIMUM QUANTITY:              ___ servings
MAXIMUM PICKUP DISTANCE:       ___ km

PACKING AND SEGREGATION
  Perishable / non-perishable segregated    [Sch-I 1(1)]
  Covered, clean containers                 [Sch-I 2(1)]
  Date marking: pickup date + use-by date   [Sch-I 2(1)]

TRANSPORT
  Vehicle type:
  Insulated container used:  yes / no       [Sch-I 2(2)]

REJECTION RULE
  Who may refuse food:
  On what grounds:
  What happens to refused food:             [Sch-I 2(4) "Food for Disposal"]
  Who is informed:

VOLUNTEER RULE
  Hygiene training confirmed:  yes / no     [Sch-I 2(11)]
  No contact with food during illness       [Sch-I 2(10)]

RECORDS
  Food4All keeps the Schedule-II record      [reg 7]
  Retention period:          ___ years
  Who can access it:

EMERGENCY CONTACT:
SIGNED (NGO):                    DATE:
SIGNED (Food4All):               DATE:
```

**Exit gate:** signed by the NGO.

---

## Part 6 — Phase 1: the code the pilot still needs

**2–3 weeks. Runs in parallel with Part 4 — none of it waits on the NGO except 6.1.**

### 6.1 `0008_pilot_config.sql` 🔒 *(waits on the interview)*

No configuration concept exists anywhere in the codebase ✅ — verified: `profiles.city` is
free text (`0001_schema.sql:35`) and `ngos.capacity_notes` is prose (`:55`). Every SOP rule
currently lives only in the SOP.

```sql
create table public.pilot_config (
  id                  int primary key default 1 check (id = 1),
  city                text    not null,
  partner_ngo         uuid    references public.ngos(id),
  directs_food        boolean not null default false,  -- false = shadow mode
  service_radius_km   int     not null default 8,
  min_notice_minutes  int     not null default 30,     -- Sch-I 1(5)
  max_food_age_hours  int     not null default 4,
  min_servings        int     not null default 10,
  daily_capacity      int     not null default 5,
  operating_start     time    not null default '07:00',
  operating_end       time    not null default '22:00',
  accepted_food_types food_type[] not null default '{veg,nonveg,vegan,jain}',
  updated_at          timestamptz not null default now()
);
```

Readable by `authenticated`, writable by admin only. **The defaults above are placeholders.**
Fill them from Part 4.3 answers; do not ship invented numbers as if they were agreed.

Then enforce them in `src/app/donations/new/page.tsx` and `src/lib/actions.ts`: minimum notice,
operating hours, minimum servings, maximum radius.

### 6.2 `0015_search_path.sql` and the privilege-guard fix ⬜

Part 3 Step D. Do this before the pilot carries real data.

### 6.3 Volunteer hygiene attestation ⬜

The column exists (`volunteers.hygiene_training_at`, added in `0009`) ✅ but nothing writes it.

- Add the field to the volunteer section of `src/app/profile/page.tsx`
- In **live mode only** (`directs_food = true`), block assignment to a volunteer whose
  `hygiene_training_at` is null. In shadow mode, record the gap and report it — the NGO's own
  people are carrying the food, so the platform is not the one placing an untrained handler in
  contact with it.

### 6.4 `0016_rescueability.sql` ⬜

Not "food available" but *can this food realistically be rescued in time?* No machine learning
— a transparent weighted function that can be explained to an NGO in one sentence.

```
t_rem   = minutes until best_before
t_need  = estimated travel minutes + handling buffer
slack   = t_rem - t_need

if slack <= 0:  score = 0            -- hard gate: cannot be rescued in time
else:
  S_time = clamp(slack / t_need, 0, 1)
  S_dist = clamp(1 - distance_km / service_radius_km, 0, 1)
  S_vol  = 1.0 if a volunteer is available in the window else 0.2
  S_qty  = 1.0 if min_servings <= servings <= remaining daily capacity else 0.5

  score  = 100 * (0.40*S_time + 0.25*S_dist + 0.25*S_vol + 0.10*S_qty)
```

Bands: **≥ 70 High**, **40–69 Medium**, **< 40 Low**.

Implement as a **function over `now()`, never a stored column** — a stored score is wrong one
minute after it is written.

Three caveats that must appear wherever the score appears:

1. **The weights are a guess until Phase 5.** Calibrating them against 20–30 real outcomes is
   one of the pilot's deliverables. Shipping them as if they were measured repeats exactly the
   mistake of claiming the system reduces food waste before measuring it.
2. **The hard gate is the part worth shipping now.** Even uncalibrated, `slack <= 0 → 0`
   correctly refuses to advertise food that cannot physically be collected in time.
3. **The score is a location side-channel. Publish the band, not the number.** `score` is a
   function of `distance_km`. A recipient who knows their own coordinates can invert a
   published 0–100 score to recover the distance to the donation — and distance from a known
   point narrows the true location far more than the rounded coordinate does. So pre-claim:
   publish only the three-value band, and compute `distance_km` from the **masked** coordinate
   in `donations_public`, never the true one. Post-claim the exact address is already disclosed
   to that NGO, so the full number is fine there.

That third point is the project's own privacy work being undone by a convenience feature. It is
worth a paragraph in the paper.

### 6.5 Admin pilot screen ⬜

`src/app/admin/pilot/page.tsx`: edit `pilot_config`, review the NGO verification checklist
(Part 7.1), and see the register coverage counters. `/records` already exists and already
exports CSV ✅ — this screen is for the pilot's own settings, not a second register.

### 6.6 Replace the third-party QR service ⬜

`src/components/QRShareCard.tsx:4` and `FoodSafetyLabel.tsx` both build QR codes by calling
`api.qrserver.com` ✅ (verified by reading the files). Two problems for a pilot:

- every donation id is sent to an external host
- a label printed without a network connection has no QR at all

For a QR code that is part of a statutory label, the second is the serious one. Either add a
local QR dependency or generate the matrix in-process.

---

## Part 7 — Phase 2: onboarding

**2 weeks, after Parts 5 and 6.**

### 7.1 NGO verification ⬜

`ngos.verification_status` already exists with `pending/verified/rejected` ✅, and
`0007_privilege_guards.sql` already prevents an NGO from verifying itself ✅. What is missing
is *what verification means*. Record each item; do not just flip the flag.

| Item | Driver |
|---|---|
| Organisation legal name and registration number | `ngos.registration_no` |
| FSSAI registration or licence number, **or** a written reason none is required | reg 5(1) |
| Contact person and phone | exists |
| Operating address, confirmed by visit | exists |
| Service area / radius | → `pilot_config` |
| Transport capability | reg 5(2) |
| Storage and reheating capability | reg 5(2); `ngos.has_reheating` |
| Who may accept donations on the NGO's behalf | `ngos.authorised_acceptor` |
| Signed pilot SOP | Part 5 |

> **Do not make every document mandatory in the UI.** NGO legal form varies — trust, society,
> Section 8 company, temple committee — and so does whether an FSSAI registration is required
> at their scale. Model this as a checklist with *confirmed / not applicable / pending* plus a
> note, not as nine `NOT NULL` columns. Forcing a document that does not exist pushes people
> into entering a fake value, and a fake value in a compliance record is worse than a blank.

### 7.2 Donor onboarding — 3 to 5 donors ⬜

Fields: name, contact, FSSAI registration/licence number, location, usual food types, typical
surplus quantity, typical surplus time, pickup window.

Also record each donor's **usual surplus pattern** as free text:

> Restaurant A — usually 20–40 meals, between 21:30 and 22:30, mostly rice + dal + vegetables.

After two weeks the recorded donations either confirm or contradict it. Both outcomes are
findings. This is also the only data any future prediction feature would need — but that
feature is Phase 8+, not now.

### 7.3 Volunteer onboarding — 3 to 5 volunteers ⬜

`volunteers` already has `vehicle_type`, `service_radius_km`, `is_available` ✅.

Add only hygiene-training confirmation and availability windows. No KYC, no fifty fields, no
document upload. A volunteer who cannot sign up in two minutes will not sign up.

### 7.4 Exit gate

Every checklist in 7.1 complete; donors and volunteers onboarded; `pilot_config` populated from
real answers.

---

## Part 8 — Phase 3: twenty to thirty donations

**6–8 weeks. This is the phase that produces the result.**

### 8.1 Shadow mode — what it means in software terms

Decision taken 6 October: the first donations are **recorded, not directed**.

| | Shadow mode (Phase 3) | Live mode (Phase 7) |
|---|---|---|
| Donor | Real, posts in the app | Real, posts in the app |
| NGO | Real, accepts in the app | Real, accepts in the app |
| Who moves the food | The NGO's existing process | A volunteer assigned by the app |
| Food-safety risk added by the app | **None** | Real, carried by the pilot |
| Data captured | Timings, distances, quantities, failure reasons — all of it | Same |
| What it cannot test | Whether the app changes behaviour | — |

Shadow mode yields the entire research dataset with no added liability, while the NGO licence
and donor registrations are being confirmed. The limitation — that it does not prove the app
*improves* rescue rates — goes in the paper as a stated limitation, not hidden.

**Software consequence:** one boolean, `pilot_config.directs_food`. When false, the volunteer
assignment is recorded as reported by the NGO rather than assigned by the system, and the UI
says so plainly. No separate code path, no fork of the state machine.

### 8.2 The daily loop

1. Donor posts surplus food in the app, including preparation time and best-before.
2. The NGO accepts it in the app.
3. The NGO's own process collects and distributes the food.
4. Someone records pickup and delivery in the app, with servings delivered and distribution
   area (Schedule-II(10) and (11)).
5. If it did not happen: record the reason. Either at the transition (`cancelled`, `rejected`)
   or afterwards via the annotation screen for rows the sweeper expired.
6. Print the label for at least some donations and note whether it was usable in practice.

### 8.3 What to collect — and what not to

**Collect:** everything in Schedule-II (Appendix A.3), every state transition with actor and
timestamp (already automatic ✅), structured failure reasons, the Rescueability band at claim
time, distances, and volunteer response latency.

**Do not collect:** beneficiary names, photographs of beneficiaries, caste or religion, or any
individual-level recipient data. Schedule-II(11) asks for the *area* where food is distributed,
not who ate it. The NGO's beneficiary records are the NGO's.

There is a real tension here: data minimisation argues for keeping less, while the
due-diligence defence under s.80(B) of the FSS Act argues for keeping enough to show the donor
acted carefully. The resolution for the pilot: keep the full Schedule-II record for the
retention period named in the SOP, keep the complete transition audit trail, and keep nothing
about identifiable beneficiaries.

### 8.4 Exit gate

20 or more donations recorded with outcomes — including the failures, with reasons.

**If the count falls short:** report the real N and widen the window. Do not pad it. A paper
that says "14 donations over 9 weeks, here is the failure distribution" is honest and
publishable; one that implies 30 when there were 14 is neither.

---

## Part 9 — Phases 4 to 6: measure, analyse, fix

### 9.1 Phase 4 — the metrics table (1 week)

Filled from real data. Until then every cell stays empty. No projections.

| Metric | Source |
|---|---|
| Donations posted | `donations` count |
| Donations completed | `status = 'completed'` |
| Donations expired | `status = 'expired'` |
| Donations rejected | `status = 'rejected'` |
| **Completion rate** | completed ÷ posted |
| Median time: posted → claimed | `donation_events` |
| Median time: claimed → picked up | `donation_events` |
| Median time: picked up → delivered | `donation_events` |
| Median pickup distance | donor ↔ NGO, via `src/lib/haversine.ts` |
| Servings offered vs delivered | `servings_estimate` vs `deliveries.servings_delivered` |
| Failure reason distribution | `donation_outcomes.reason` |
| Success rate by hour of day | `created_at` × outcome |
| Volunteer response latency | assignment → `picked_up` |
| **Rescueability at claim vs actual outcome** | the score's validation |
| **Schedule-II field coverage** | how often each legally required field was actually filled |

The last two rows are what make this a results paper rather than a proposal. The claim becomes:

> *"In a controlled single-city pilot, X of Y donation attempts completed, with the following
> failure distribution…"*

instead of *"our proposed system can reduce food waste."* The second sentence is
unfalsifiable; the first is a result.

### 9.2 Phase 5 — failure analysis and calibration (2 weeks)

The closed failure list, mirrored in `failure_reason` (`0010b`) and
`src/types/database.ts` ✅:

| Reason | When it applies |
|---|---|
| `no_volunteer` | Nobody available in the window |
| `ngo_capacity_full` | NGO at `daily_capacity` |
| `donor_cancelled` | Donor withdrew |
| `pickup_too_far` | Beyond `service_radius_km` |
| `insufficient_time` | Not enough time before `best_before` |
| `food_unsafe` | Refused on inspection — Schedule-I 2(4) |
| `food_below_minimum` | Under `min_servings` |
| `donor_unreachable` | No contact at pickup |
| `ngo_unreachable` | No contact at handover |
| `outside_operating_hours` | Outside the NGO's hours |
| `other` | Requires a note |

Why a closed enum and not free text: `donation_events.note` has been free text since
`0001_schema.sql:121` ✅, and free text cannot be counted. The sentence the paper needs —
*"42 % of failed rescues happened because no volunteer was available after 21:00"* — is
impossible if every operator phrases the cause differently.

Phase 5 work:

1. Produce the failure distribution.
2. Review every `other` entry. Promote any recurring cause into the enum.
3. Calibrate the Rescueability weights against actual outcomes. If the data does not support
   the weights, say so and ship the hard gate alone.
4. Check whether the score had any predictive value at all. A negative result here is still a
   result, and reporting it is what separates this from a brochure.

### 9.3 Phase 6 — fix what the data exposed (2–3 weeks)

Revise the SOP and the system. Then stop.

> **Phase 6 is a complete, publishable, defensible end point.** Everything beyond it is
> optional. Do not let Phase 7 become the reason the project has no finished result.

---

## Part 10 — Phases 7 and 8: live mode and expansion 🔒

**Gated absolutely. Do not begin until all five conditions are met.**

1. Partner NGO's FSSAI registration or licence status confirmed **in writing** — reg 5(1).
2. Every pilot donor's FSSAI registration/licence number recorded — reg 5(1), *"reliable
   sources having valid registration or license"*.
3. Pilot SOP signed — Part 5.
4. Volunteer hygiene-training attestation collected — Schedule-I 2(11).
5. **A written answer to: is the Food4All platform itself a food business operator?**

On (5): the platform never possesses food, so most likely not — but that is a reading, not an
opinion, and it needs a food-law practitioner. **Start this conversation in Phase 0a, not
Phase 6.** It is the single longest-lead item in the document and the one most likely to stop
live mode outright.

> **Not legal advice.** Appendix A maps primary text to schema. A practitioner must confirm
> items 1 and 5 before food moves under the app's direction.

Phase 8 — a second NGO, then city-wide — is out of this plan's scope. Writing it down now
would be inventing detail about a situation that does not exist yet.

---

## Part 11 — The research paper track

**Runs in parallel from today. Does not depend on the pilot until Phase 4.**

### 11.1 What is already done ✅

`paper/Food4All_Paper.md` — 22 pages, *"Rounding Is Not Masking: Location Disclosure,
Workflow Integrity, and Statutory Due Diligence in Food-Rescue Platforms"*, draft v0.1.
Contains the measured privacy results (Part 1.4), a threat model, the database-enforcement
argument, and the statutory mapping.

It also contains a **Disclosure** section stating that the audited system is the author's own
and the criticised rounding predicate is the author's own code. Keep that. A reviewer who
discovers it independently reads the whole paper differently.

### 11.2 Blocking items, with honest effort estimates

| # | Item | Effort | Needs |
|---|---|---|---|
| 1 | Clear every `[CITE-CHECK]` marker in the references | Hours | Nothing |
| 2 | Demonstrate or retract the covert channel and the null-subject hazard (§6.3, §6.5) | Hours | Local DB only |
| 3 | Benchmark the row-dependent policy predicate (§6.4) | Hours | Local DB only |
| 4 | Measure realised spatial *k* from OSM extracts for the four cities, with a completeness correction (§5.2) | Days | OSM extracts |
| 5 | Utility cost to volunteers (§9 row 8) | Days | Routing simulation — **or scope the paper to defer it explicitly** |
| 6 | Food-law practitioner's opinion on §7.4 | Weeks | 🔒 External. Same conversation as Part 10 item 5. |
| 7 | Decide whether to split §6 (the database material) into a separate short paper | A decision | — |

Items 1–3 need nothing but time and should be done in the Phase 0a waiting weeks. Item 4 is
the largest genuinely-blocking piece of work.

### 11.3 Venue path

Avoid APC-funded journals that solicit by email (the IJSER / IJRASET / IRJET family). They are
not peer-review venues, and a publication there reads as a negative signal to anyone who knows
the landscape.

Intended path, in order:

1. **arXiv** (`cs.CY`, cross-listed `cs.CR`) — immediate, timestamps the work, costs nothing.
2. **ACM COMPASS** — computing and sustainable societies; the natural fit.
3. **ACM ICTD** — information and communication technologies and development.
4. **PoPETs / WPES** — if the paper narrows to the privacy result alone.

### 11.4 The honest position on publication

Writing a submittable paper is achievable and largely done. **Publication cannot be
guaranteed** — peer review is the gatekeeper and no amount of preparation changes that. The
right framing for a viva or an interview is "submitted to X" or "preprint on arXiv", never
"published" before it is.

---

## Part 12 — The viva and placement track

### 12.1 What exists ✅

`Food4All_PI_Answers.md` — thirteen topics at B1/B2 English, each a 20–30 second spoken answer.
Includes the two guardrails: never claim "India's first app", and a prepared answer for the
measured privacy bug.

### 12.2 The demo script to rehearse

A demo that shows the system refusing to do something is far stronger than one that shows a
happy path. Sequence:

1. Post a donation as a donor. **Leave the preparation time blank with "cooked" ticked.** It is
   refused — and the refusal comes from the database, not the form.
2. Fill it in, publish, claim as the NGO, assign a volunteer, mark picked up.
3. **Reject the food** with reason `food_unsafe`. Show that the system has an honest state for
   this, and that `rejected → completed` is impossible.
4. Open `/records`. Show the twelve Schedule-II columns and the coverage counters — including
   the gaps.
5. Open `/trace/<id>`. Print the label. Point out that all five reg 6(3) fields are on it.
6. Attempt a direct `UPDATE` on the status from the SQL editor as a non-privileged role. It is
   refused by the trigger.

Step 6 is the one that lands with a technical examiner, and step 4 with a non-technical one.

### 12.3 Stale claims to fix before any viva ⬜

These are in committed documents and will be read:

- `README.md` says **7 security holes**; `Food4All_Build_Notes.md` PART 6 says **"Chaar
  security holes"** (four). They cannot both be right. Count them against
  `0006`/`0007` and correct both.
- `Food4All_Build_Notes.md` §12.2 lists the Leaflet map browser verification as an open gap.
  Still open ⬜ — it needs a human looking at a real browser.
- Any document still describing the location rounding as privacy protection must be corrected.
  Part 1.4 measured it. A document that contradicts your own measurement is the worst thing to
  hand an examiner.

### 12.4 Housekeeping before any commit ⬜

Verified present today ✅:

- `_verify/` — holds `surplus2019.pdf` and `.txt`
- `.research/` — holds `fss_act_2006.pdf`/`.txt`, `raw_claims.md`, `raw_verdicts.md`
- `_verify_surplus2019.pdf` — a stray duplicate in the project root

These are research scratch files. Add them to `.gitignore` or remove them. Also note: the
project is **not currently a git repository** ✅ — nothing has been committed at any point.
Initialising one and making a first commit is itself a task.

`.env.local` is where the Supabase keys live. `SUPABASE_SERVICE_ROLE_KEY` must stay empty and
must never be shared — it bypasses RLS, which would make every security assertion in the test
suite vacuous. The e2e harness uses the anon key deliberately (`scripts/e2e-test.mjs:27`) ✅.

---

## Part 13 — Master timeline

Weeks are from the day Part 3 goes green. Three tracks run in parallel; the pilot track is the
only one with hard dependencies.

| Week | Pilot track | Code track | Paper track |
|---|---|---|---|
| 0 | — | **Part 3 gate**: typecheck, build, migrations, tests | — |
| 1–2 | Shortlist 12–15 NGOs, send first contacts | `0015_search_path` + privilege-guard fix | Clear `[CITE-CHECK]`; covert-channel demo or retraction |
| 2–3 | Follow up; start the food-law practitioner conversation 🔒 | Rescueability (6.4); QR replacement (6.6) | Policy-predicate benchmark |
| 3–4 | Workflow interview | Volunteer hygiene UI; admin pilot screen | Begin OSM *k* measurement |
| 5 | Draft and sign the SOP | `0008_pilot_config` from real answers | OSM *k* measurement |
| 6–7 | Onboard NGO, donors, volunteers | Enforce `pilot_config` rules in the donation form | Fold *k* results into §5 |
| 8–15 | **20–30 shadow donations** | Fix only what the pilot exposes | Finish everything except the pilot results |
| 16 | Measure (Part 9.1) | — | — |
| 17–18 | Failure analysis; calibrate Rescueability | — | Write the results section |
| 19–21 | Revise SOP and system | — | Internal review, then arXiv |
| — | **Phase 6 complete — defensible end point** | — | Submit to COMPASS or ICTD |

Total: roughly **21 weeks (≈5 months)** to a complete, publishable Phase 6. That fits the
4–6 month runway with slack, provided Part 3 and Part 4 start on the same day.

The critical path is **Part 4, not the code.** If no NGO replies for six weeks, nothing
downstream moves. That is the risk worth managing most actively.

---

## Part 14 — Risk register

| Risk | Likelihood | Mitigation |
|---|---|---|
| No NGO agrees | Medium | Contact 12–15, not 2. Temple and langar kitchens are the most likely yes — they already distribute cooked food daily. |
| NGO agrees, then drops out mid-pilot | Medium | Shadow mode leaves their process undisturbed, which removes the usual reason for dropping out. |
| Fewer than 20 donations | Medium | 8-week window with 3–5 donors. Report the real N; widen the window rather than padding. |
| The platform is held to be an FBO | Unknown 🔒 | Longest-lead item. Start in Phase 0a. Phase 6 remains publishable even if live mode is ruled out. |
| Temperature field goes unfilled | High | Nullable by design; the register reports coverage. Expected, not a failure. |
| Rescueability weights never calibrate | Medium | Ship the hard gate alone. A negative result is a reportable result. |
| Migrations fail on existing test data | Medium | `0009` adds its constraint `NOT VALID` first and reports the offending row count rather than aborting. |
| The project stalls at Phase 6 with no paper | Medium | Paper track runs in parallel from week 1 and is largely independent of the pilot. |
| Hidden type or build errors from the last two days | **Unknown** ⚠️ | Part 3 Step A. Unverified for three days — this is the single largest known unknown in the document. |

---

## Part 15 — Decisions still open

These need an answer from you, not from me. None of them blocks Part 3.

1. **Which city.** Determines the NGO shortlist and nothing else in this plan.
2. **`food_temp_c` nullable (current) or mandatory.** Recommend keeping it nullable — Part 4.3.
3. **Schedule-II export location.** Already built into `/records` as CSV ✅. Does the NGO also
   need a periodic emailed copy, or is on-demand enough?
4. **Retention period** for the Schedule-II record. Needs the practitioner's input; goes in the
   SOP either way.
5. **Attempt live mode (Phase 7) at all,** or close at Phase 6 with shadow-mode results.
   Phase 6 alone is publishable; Phase 7 adds real liability.
6. **Split §6 of the paper** (the database-enforcement material) into its own short paper, or
   keep one longer paper.

---

## Appendix A — The verified legal mapping

Every row quoted from `_verify/surplus2019.txt`.

### A.1 Definitions that bind the pilot

- **"surplus food"** — reg 2(1)(d): *"any leftover unused portions of safe food that have not
  been served to the customers"*. Food already served to a customer is **not** surplus food and
  falls outside the regulation. Captured as `donations.not_previously_served`, defaulting to
  **false** because only the donor can make that assertion.
- **"surplus food distribution organisation" (SFDO)** — reg 2(1)(e): *"any person or any
  organisation that collects surplus food from food donor and distributes directly to any
  person free of cost without any profit."* This is the NGO's legal identity in the pilot.
- **"food donor"** — reg 2(1)(b): *"any person or food business operator who donates surplus
  food"*.

### A.2 Requirement → system mapping

| Provision | Operative requirement | Status |
|---|---|---|
| reg 4(3) | Donor shall not distribute unsafe food to an SFDO | Implicit |
| reg 4(4) | Handover *"at a reasonable time before it gets spoiled or its expiry"* | ✅ `best_before` + sweeper (`0005`) |
| reg 5(1) | SFDO regulated under the Licensing and Registration Regs 2011; food *"obtained from reliable sources having valid registration or license"* | ⚠️ Columns added in `0009`; no data yet |
| reg 5(2) | SFDO shall have facilities for *transport, storage and reheating* | ⚠️ `ngos.has_reheating`, `transport_notes` added |
| reg 5(3) | No distribution after expiry of shelf life | ⚠️ Partial — the sweeper de-lists, but nothing blocks a `delivered` transition after `best_before` |
| reg 6(3) | Prepared-food label: name, **source**, date of preparation, last date of consumption, veg/non-veg | ⚠️ All five rendered by `FoodSafetyLabel` |
| reg 6(4) | *"The information on the label shall not be masked in any manner"* | ✅ No conflict — A.4 |
| reg 7 + Sch-II | 12-field donation record | ⚠️ `surplus_food_register` view (`0014`) |
| Sch-I 1(1) | Segregate into perishable / non-perishable | ⚠️ `donations.is_perishable` |
| Sch-I 1(5) | Donor *"shall give an advance notice"* to the SFDO | ⬜ `min_notice_minutes` — needs `0008` |
| Sch-I 2(1) | Containers date-marked with *pick-up date and use-by date* | ⚠️ On the printed label |
| Sch-I 2(4) | Food unfit for human consumption marked *"Food for Disposal"* | ⚠️ The `rejected` state (`0010a`/`0010b`) |
| Sch-I 2(6) | Refrigerator below 7 °C | Out of software scope — SOP |
| Sch-I 2(10) | No contact with food during communicable illness | Out of software scope — SOP |
| Sch-I 2(11) | Volunteers in direct contact with food *"shall have training in health and personal hygiene"* | ⚠️ Column added; no UI yet (6.3) |
| reg 8 | State-level monitoring committee exists | Context only |

### A.3 Schedule-II — the twelve mandatory fields

| # | Field | Source column |
|---|---|---|
| 1 | Name and address of food donor organisation | `profiles.donor_org_name` / `full_name`; `donations.pickup_address` |
| 2 | Name and address of SFDO | `ngos.org_name`, `ngos.address` |
| 3 | Donation date | `donations.created_at` |
| 4 | Name of the food product (item) | `donations.title` |
| 5 | Batch number of food product | `donations.batch_no` *(added `0009`)* |
| 6 | Date of manufacturing | `donations.prepared_at` *(constraint added `0009`)* |
| 7 | Best before or expiry date | `donations.best_before` |
| 8 | Quantity donated by food donor | `quantity_desc`, `servings_estimate` |
| 9 | Temperature of food | `donations.food_temp_c` *(added `0009`, nullable)* |
| 10 | Quantity distributed by SFDO | `deliveries.servings_delivered` |
| 11 | Area where food is distributed | `deliveries.distribution_area` *(added `0009`)* |
| 12 | Date of distribution | `deliveries.delivered_at` |

Nine of twelve already existed. That is why no rewrite was ever needed.

### A.4 Two findings worth stating explicitly

**The QR passport is the statutory label.** reg 6(3) requires exactly five things on donated
prepared food, and all five already existed in the schema. So printing the trace card and
attaching it to the container is not a demo feature — it is the label the regulation asks for.
That reframing came from reading reg 6(3), not from product design.

**reg 6(4) does not conflict with the location masking.** *"The information on the label shall
not be masked in any manner"* governs the label handed over with the food, which carries the
source in full. The masking in `donations_public` governs the pre-claim board listing shown to
parties who have not accepted the donation. Different artefact, different audience. Worth
stating in the paper so a reviewer does not see a contradiction that is not there.

### A.5 From the FSS Act 2006

- **s.3(1)(n)** defines a food business as carried on *"whether for profit or not"* — a
  nonprofit is not outside the Act.
- **s.80(B)** provides a due-diligence defence, with the burden on the accused. This is why the
  audit trail is not merely a feature: it is the evidence that the donor acted carefully.
- **India has no equivalent of the US Bill Emerson Good Samaritan Food Donation Act.** Verified
  from two independent sources in earlier research. The donor is therefore *not* shielded by a
  dedicated statute, which is precisely why the record matters more here than it would in a
  jurisdiction that has one.

---

## Appendix B — Commands

```bash
# the Part 3 gate
cd "/c/Users/Harsh Tiwari/Documents/ChatGPT/Food4all" && npx tsc --noEmit && npm run build

# the e2e suite (needs .env.local with the anon key)
cd "/c/Users/Harsh Tiwari/Documents/ChatGPT/Food4all" && node scripts/e2e-test.mjs

# reproduce the privacy measurements
cd "/c/Users/Harsh Tiwari/Documents/ChatGPT/Food4all" && python paper/eval/rounding_vs_laplace.py 120000

# rebuild any document as PDF
cd "/c/Users/Harsh Tiwari/Documents/ChatGPT/Food4all" && powershell -NoProfile -ExecutionPolicy Bypass -File tools/md2pdf.ps1 -Markdown Food4All_Master_Plan.md -Title "Food4All - Master Plan"
```

Migration order, as a single reminder: `0009` → `0010a` **alone** → `0010b` → `0011` → `0012`
→ `0013` immediately after → `0014`.

---

## The one-paragraph version

The architecture is strong and the privacy measurement is already the project's best evidence.
What has never happened is a single real donation. The plan is therefore: spend one day proving
the last two days of code actually compiles and runs; spend the first month hunting an NGO
while finishing the paper's local work; run twenty to thirty donations in shadow mode so the
app records reality without carrying food-safety risk; then report what actually broke and why.
Phase 6 is the finish line. Everything past it is optional, and treating it as mandatory is the
most likely way to end up with no result at all.



