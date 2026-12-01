# Food4All — Single-City Pilot Design

**Status:** approved by Harsh on 6 October 2026 — open for external audit before implementation lands.
**Decisions locked:** shadow mode first · no NGO identified yet · 4–6 month runway

> **For the audit:** every legal claim in §3 and §6 is quoted from the gazette text in `_verify/surplus2019.txt`, not from a summary. Every code claim carries a file and line reference. The two judgement calls I most want challenged are in §7.2 (nullable `food_temp_c`) and §10 (publishing a Rescueability band instead of a number).

---

## Context

Food4All's architecture is already strong: a 9-status donation lifecycle enforced by a `SECURITY DEFINER` RPC plus BEFORE UPDATE triggers, row-level security, an append-only audit table, an auto-expiry sweeper, and 27/27 e2e tests passing. What does **not** exist is a definition of the real-world pilot. The product was built for "India", which means it was built for nobody in particular.

This plan stops feature addition and converts Food4All from a broad prototype into one city, one NGO, a handful of donors and volunteers, and 20–30 recorded donations. The deliverable of the pilot is not an app — it is an answer to one question:

> **Can a surplus-food donation be completed safely from donor to beneficiary, and when it fails, why does it fail?**

Two things changed my view of the scope while preparing this, both from reading the actual regulation rather than a summary of it:

1. **The law already dictates part of the schema.** The *Food Safety and Standards (Recovery and Distribution of Surplus Food) Regulations, 2019* (F. No. REG/11/27/Surplus Food/FSSAI-2017, notified 26 July 2019; compliance mandatory from 1 July 2020) specifies a 12-field donation record in Schedule-II and a 5-field label for prepared food in regulation 6(3). Three Schedule-II fields are missing from the schema, and one existing field is required-by-comment but unenforced. These are not features — they are compliance defects.

2. **The state machine cannot represent food being refused.** `picked_up` has exactly one outgoing edge, to `delivered` (`supabase/migrations/0003_state_machine.sql:20`). The regulation expressly contemplates food found unfit (Schedule-I 2(4), "Food for Disposal"). Today, an NGO that rejects food at the door has no honest path through the system. This is the single most important code change the pilot needs, and it is forced by law and reality, not by feature creep.

The intended outcome: a pilot that produces defensible numbers for the research paper, and a system that cannot record a lie about what happened to food.

---

## 1. Scope lock

| In scope | Out of scope |
|---|---|
| One city, one verified NGO | Multi-city, multi-NGO |
| 3–5 donors, 3–5 volunteers | Open public sign-up |
| 20–30 recorded donations | Scale, growth, marketing |
| Shadow-mode recording first | App directing real food on day one |
| Structured failure reasons | AI chatbot, image freshness detection |
| Rescueability as decision support | ML models, blockchain, 15 roles |
| FSSAI Schedule-II compliant records | Nationwide dashboard |

**Explicitly not building:** AI chatbot, freshness-from-photo, blockchain, multi-city dashboard, additional user roles. The strongest claim this project can make is *measured operational reliability*, not buzzwords. Every one of those additions would weaken it by diluting the thing that is actually defensible.

---

## 2. Shadow mode — what it means in software terms

Decision taken: the first donations are **recorded, not directed**.

| | Shadow mode (Phase 3) | Live mode (Phase 7) |
|---|---|---|
| Donor | Real, posts in the app | Real, posts in the app |
| NGO | Real, accepts in the app | Real, accepts in the app |
| Who actually moves the food | NGO's existing process | Volunteer assigned by the app |
| Food-safety risk added by the app | **None** | Real, carried by the pilot |
| Data captured | Timings, distances, quantities, failure reasons — all of it | Same |
| What it cannot test | Whether the app changes behaviour | — |

Shadow mode gets you the entire research dataset with no added liability, while the NGO licence and donor FSSAI registrations are being confirmed. The honest limitation — that it does not prove the app *improves* rescue rates — gets stated in the paper as a limitation, not hidden.

**Software consequence:** one boolean in pilot config, `directs_food`. When false, the volunteer assignment step is recorded as reported by the NGO rather than assigned by the system, and the UI says so plainly. No separate code path, no fork of the state machine.

---

## 3. The legal gate — verified against the regulation text

Local copy of the primary source: `_verify/surplus2019.txt` (extracted from the gazette PDF). Every row below is quoted from it, not paraphrased from a summary.

### 3.1 Definitions that bind the pilot

- **"surplus food"** — reg 2(1)(d): *"any leftover unused portions of safe food that have not been served to the customers"*. Food already served to a customer is **not** surplus food and is outside the regulation. The system does not currently capture this attestation.
- **"surplus food distribution organisation" (SFDO)** — reg 2(1)(e): *"any person or any organisation that collects surplus food from food donor and distributes directly to any person free of cost without any profit."* This is the NGO's legal identity in the pilot.
- **"food donor"** — reg 2(1)(b): *"any person or food business operator who donates surplus food"*.

### 3.2 Requirement → system mapping

| Provision | Operative requirement | Status today |
|---|---|---|
| reg 4(3) | Donor shall not distribute unsafe food to an SFDO | Implicit only |
| reg 4(4) | Handover *"at a reasonable time before it gets spoiled or its expiry"* | ✅ `best_before` + sweeper (`0005_expiry.sql`) |
| reg 5(1) | SFDO regulated under Licensing & Registration Regs 2011; food *"obtained from reliable sources having valid registration or license"* | ❌ **No FSSAI licence field on donor or NGO** |
| reg 5(2) | SFDO shall have facilities for *transport, storage and reheating* | ❌ Not captured |
| reg 5(3) | No distribution after expiry of shelf life | ⚠️ Partial — sweeper de-lists, but nothing blocks a `delivered` transition after `best_before` |
| reg 6(3) | Prepared-food label: name, **source**, date of preparation, last date of consumption, veg/non-veg | ✅ All five fields exist — see §6 |
| reg 6(4) | *"The information on the label shall not be masked in any manner"* | ✅ No conflict — see §6 |
| reg 7 + Sch-II | 12-field donation record | ❌ **3 fields missing** |
| Sch-I 1(1) | Segregate into perishable / non-perishable | ❌ `storage_condition` is not the same thing |
| Sch-I 1(5) | Donor *"shall give an advance notice"* to the SFDO | ❌ No minimum-notice rule |
| Sch-I 2(1) | Containers date-marked with *pick-up date and use-by date* | ⚠️ Timestamps exist; no explicit date-marking step |
| Sch-I 2(11) | All volunteers in direct contact with food *"shall have training in health and personal hygiene"* | ❌ No attestation on `volunteers` |
| Sch-I 2(6) | Refrigerator below 7 °C | Out of software scope — belongs in the SOP |
| reg 8 | State-level monitoring committee exists | Context only; no system requirement |

### 3.3 Schedule-II: the 12 mandatory record fields

| # | Schedule-II field | Where it lives today |
|---|---|---|
| 1 | Name and address of food donor organisation | `profiles.donor_org_name` + `donations.pickup_address` |
| 2 | Name and address of SFDO | `ngos.org_name`, `ngos.address` |
| 3 | Donation date | `donations.created_at` |
| 4 | Name of the food product (item) | `donations.title` |
| 5 | **Batch number of food product** | ❌ **missing** |
| 6 | Date of manufacturing | `donations.prepared_at` — ⚠️ unenforced, see §3.4 |
| 7 | Best before / expiry date | `donations.best_before` |
| 8 | Quantity donated by food donor | `quantity_desc`, `servings_estimate` |
| 9 | **Temperature of food** | ❌ **missing** (`storage_condition` is a category, not a measurement) |
| 10 | Quantity distributed by SFDO | `deliveries.servings_delivered` |
| 11 | **Area where food is distributed** | ❌ **missing** |
| 12 | Date of distribution | `deliveries.delivered_at` |

Nine of twelve fields already exist. That is the good news and it is why no rewrite is needed.

### 3.4 One unenforced field (verified defect)

`supabase/migrations/0001_schema.sql:86` declares:

```sql
prepared_at  timestamptz,   -- MANDATORY when is_cooked
```

Nothing enforces it. There is no CHECK constraint, `src/components/DonationForm.tsx:97` has no `required` attribute, and `src/lib/actions.ts:55` explicitly writes `null` when the field is blank. A cooked-food donation can therefore be published with no preparation time — which fails Schedule-II(6) and makes a reg 6(3)-compliant label impossible to print.

Fix is one constraint plus one form attribute. This is the cheapest high-value change in the whole plan.

### 3.5 Gate conditions before any real food moves

Shadow mode means these do **not** block Phase 3 data collection, but they block Phase 7 (live mode) absolutely:

1. Partner NGO's FSSAI registration or licence status confirmed in writing (reg 5(1)).
2. Every pilot donor's FSSAI registration/licence number recorded (reg 5(1), *"reliable sources having valid registration or license"*).
3. Pilot SOP signed by the NGO (§5).
4. Volunteer hygiene-training attestation collected (Sch-I 2(11)).
5. A written answer to: **is the Food4All platform itself a food business operator?** It never possesses food, so most likely not — but this needs a food-law practitioner's opinion, not my reading. Start this early; it is the longest-lead item in the plan.

> **Not legal advice.** I read the primary text and mapped it to the schema. A practitioner must confirm items 1 and 5 before food moves under the app's direction.

---

## 4. Phase map (4–6 month runway)

| Phase | What happens | Duration | Gate to exit |
|---|---|---|---|
| **0a** | NGO outreach — shortlist, contact, meetings | 3–4 weeks | One NGO agrees to a workflow interview |
| **0b** | Workflow interview + SOP drafting | 1–2 weeks | SOP drafted and agreed |
| **1** | Pilot-mode code changes (§7) | 2–3 weeks | Compliance defects closed, tests green |
| **2** | Onboard 1 NGO, 3–5 donors, 3–5 volunteers | 2 weeks | All verification checklists complete |
| **3** | **20–30 shadow-mode donations** | 6–8 weeks | 20+ donations recorded with outcomes |
| **4** | Measure everything (§10) | 1 week | Metrics table filled from real data |
| **5** | Failure analysis + Rescueability calibration | 2 weeks | Failure distribution known |
| **6** | Fix what the data exposed | 2–3 weeks | SOP and system revised |
| **7** | Live mode — app directs food | — | Legal gate §3.5 fully cleared |
| **8** | Second NGO, then city-wide | — | Out of this plan's scope |

Phases 0a and 1 run in parallel: outreach is calendar-bound and waiting on replies, code changes are not. That overlap is what makes 4–6 months comfortable rather than tight.

---

## 5. Phase 0a — finding an NGO (no partner identified yet)

### 5.1 Where to look, in priority order

1. **College NSS / NCC / Rotaract unit** — warmest introduction available, and they often already run food drives. Ask the faculty coordinator first.
2. **NGO Darpan** (NITI Aayog's NGO registry) — filter by your city and by the "Food Processing"/"Nutrition" sector. Gives you registration numbers up front, which feeds §6.2 directly.
3. **Existing food-rescue groups in your city** — Robin Hood Army and Feeding India chapters operate as local volunteer units and are used to this conversation.
4. **Temple / gurudwara / mosque kitchens and community langars** — already do daily cooked-food distribution at scale, and already handle the hygiene questions.
5. **Local FSSAI-registered shelters and orphanages** — smaller volume, but much easier to get a signed SOP from.

Target: contact 12–15, expect 2–3 replies, expect 1 to say yes. Build the shortlist as a simple spreadsheet before sending anything.

### 5.2 First contact — what to say

Do **not** open with the app. Open with a question, and ask for 30 minutes.

> Namaste, I'm Harsh — final-year Computer Science student at <college>. I'm researching how surplus cooked food actually moves from restaurants to organisations like yours, and where that process breaks.
>
> I'm not selling anything and I'm not asking for money. I'd like 30 minutes to understand how your food collection works today. If what I'm building turns out to be useful to you, I'd like to record a few of your existing collections to see whether it helps — without changing anything about how you work.
>
> Would a call or a visit this week be possible?

Three things this does deliberately: it asks for information rather than adoption, it promises not to disturb their process (which is what shadow mode actually delivers), and it gives them an exit at every step.

### 5.3 The workflow interview — question bank

The system must come out of the NGO's actual working, not from imagination. Record the answers verbatim; each one maps to a config field or an SOP line.

**Food acceptance**

| Question | Maps to |
|---|---|
| Which surplus food do you accept? | `accepted_food_types` config |
| How long after cooking is cooked food still acceptable to you? | `max_age_hours` config |
| Which food do you refuse outright? | SOP "not accepted" list |
| How do you handle veg vs non-veg? | `food_type` already exists — confirm it is sufficient |
| What is the minimum quantity worth a trip? | `min_servings` config |
| Does food need to be packed before pickup? | SOP + Sch-I 1(2) |
| How much advance notice do you need? | `min_notice_minutes` config — **required by Sch-I 1(5)** |

**Logistics**

| Question | Maps to |
|---|---|
| Who collects the food today? | Decides whether volunteers are even the right model |
| What happens when nobody is available? | Failure taxonomy (§9) |
| What pickup radius can you cover? | `service_radius_km` config |
| How many donations can you handle in a day? | `daily_capacity` config |
| Do you accept donations at night? | `operating_hours` config |

**Safety**

| Question | Maps to |
|---|---|
| How do you record preparation time today? | Confirms §3.4 matters in practice |
| How do you track use-by information? | `best_before` semantics |
| What do you transport food in? | reg 5(2) facilities |
| What is your process when food must be refused? | **The `rejected` state, §8** |
| Do your volunteers get hygiene training? | Sch-I 2(11) attestation |
| Do you measure food temperature? If so, how? | Schedule-II(9) — decides whether this field is realistic |

That last question matters more than it looks. If the NGO does not and cannot measure temperature, recording it as a mandatory field produces fake data. Better to record it as optional-with-a-reason than to force a number nobody measured.

### 5.4 Pilot SOP — the document that comes before the code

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

This document is more important than any feature. It is also the artefact that makes the project credible in a viva: it proves the system came from a real operation.

---

## 6. The Food Safety Passport is the statutory label

This is the strongest product insight in the plan, and it was found by reading reg 6(3) rather than by designing a feature.

Regulation 6(3) requires that donated **prepared** food be labelled with exactly five things:

| Required on the label | Field that already exists |
|---|---|
| Name of the food | `donations.title` |
| **Source of the food** | `donations.donor_id` → `profiles.donor_org_name` |
| Date of preparation | `donations.prepared_at` |
| Last date of consumption | `donations.best_before` |
| Vegetarian / non-vegetarian | `donations.food_type` |

All five already exist. So the QR passport (`src/components/QRShareCard.tsx` + `src/app/trace/[id]/page.tsx`) is not a nice-to-have — **printed and attached to the container, it is the reg 6(3) label.** That reframes a demo feature as a compliance artefact, which is a much stronger claim in both the viva and the paper.

Two consequences:

1. The passport must render all five fields, with no field optional. This is the second reason to enforce `prepared_at` (§3.4).
2. **Reg 6(4) — *"information on the label shall not be masked in any manner"* — does not conflict with the location masking** in `donations_public`. The label carries the *source of the food* to the recipient after handover; the masking applies to the pre-claim public listing shown to parties who have not yet accepted the donation. Different artefact, different audience. Worth stating explicitly in the paper so a reviewer does not see a contradiction that is not there.

---

## 7. Code changes

Five new migrations and a small number of app changes. Nothing is rewritten; nothing existing is deleted.

### 7.1 `0008_pilot_config.sql` — the pilot's own settings

No configuration concept exists anywhere in the codebase today. `profiles.city` is free text (`0001_schema.sql:35`) and `ngos.capacity_notes` is prose (`:55`). Every rule from the SOP currently lives only in the SOP.

Single-row table, so the pilot's rules are data rather than code:

```sql
create table public.pilot_config (
  id                  int primary key default 1 check (id = 1),
  city                text    not null,
  partner_ngo         uuid    references public.ngos(id),
  directs_food        boolean not null default false,  -- false = shadow mode (§2)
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

RLS: readable by `authenticated`, writable by admin only. Values come from the §5.3 interview — do not invent them.

### 7.2 `0009_compliance.sql` — close the verified legal defects

| Change | Driver |
|---|---|
| `alter table donations add column batch_no text` | Sch-II(5) |
| `alter table donations add column food_temp_c numeric(4,1)` | Sch-II(9) |
| `alter table donations add column is_perishable boolean not null default true` | Sch-I 1(1) |
| `alter table donations add column not_previously_served boolean not null default false` | reg 2(1)(d) — attestation that this is legally *surplus food* |
| `alter table deliveries add column distribution_area text` | Sch-II(11) |
| `alter table profiles add column fssai_licence_no text` | reg 5(1) donor side |
| `alter table ngos add column fssai_licence_no text`, `add column has_reheating boolean`, `add column transport_notes text` | reg 5(1), 5(2) |
| `alter table volunteers add column hygiene_training_at timestamptz` | Sch-I 2(11) |
| **`check (not is_cooked or prepared_at is not null)`** | §3.4 — the unenforced field |

Two judgement calls worth flagging for review:

- **`food_temp_c` stays nullable.** If the NGO does not measure temperature (§5.3), a mandatory field produces invented numbers. Nullable with a recorded reason is more honest than a fabricated reading, and the paper can report coverage rather than claim compliance it does not have.
- **`not_previously_served` defaults to `false`.** It must be an explicit tick by the donor, because that tick is what makes the food legally surplus food. A default of `true` would let the system assert a legal fact nobody asserted.

The `prepared_at` constraint will fail if any existing row violates it. Check first, backfill or delete test rows, then add the constraint.

### 7.3 `0010a` / `0010b` — the `rejected` state

**This is the most important change in the plan.** Today `picked_up` has one outgoing edge:

```sql
when 'picked_up'  then p_to in ('delivered')      -- 0003_state_machine.sql:20
when 'delivered'  then p_to in ('completed')      -- :21
```

Schedule-I 2(4) expressly contemplates food found unfit — *"Food that is not fit for human consumption shall be put in a container clearly marked as 'Food for Disposal'"*. An NGO that refuses food at the door currently has no honest path: the only options are admin surgery on the row, or marking it `delivered`, which is a false record in a table that is supposed to be legal evidence.

Add a terminal `rejected` status and three edges:

```sql
when 'pickup_scheduled' then p_to in ('picked_up', 'cancelled', 'rejected')
when 'picked_up'        then p_to in ('delivered', 'rejected')
when 'delivered'        then p_to in ('completed', 'rejected')
```

Role guards: the claiming NGO or the assigned volunteer may reject; the donor may not. A rejection must carry a reason (§9).

**Two migration files, not one.** `ALTER TYPE ... ADD VALUE` is allowed inside a transaction on modern PostgreSQL, but the new value **cannot be referenced in the same transaction**. So `0010a_rejected_enum.sql` adds the value and nothing else; `0010b_rejected_transitions.sql` rewrites `is_valid_transition` and the RPC guards. Running them as one file will fail with *"unsafe use of new value of enum type"*.

### 7.4 `0011_failure_reason.sql` — structured outcomes

See §9 for the taxonomy. Schema side:

```sql
create type failure_reason as enum (
  'no_volunteer', 'ngo_capacity_full', 'donor_cancelled',
  'pickup_too_far', 'insufficient_time', 'food_unsafe',
  'food_below_minimum', 'donor_unreachable', 'ngo_unreachable',
  'outside_operating_hours', 'other'
);

alter table public.donation_events add column reason failure_reason;
alter table public.donation_events add column reason_note text;
```

**The reason belongs on `donation_events`, not on `donations`.** `donation_events` is already the append-only audit trail; putting the outcome anywhere else creates a second source of truth that can disagree with the audit log. A donation can also fail more than once in its life (claimed → released → re-claimed), and the events table loses none of that.

For querying convenience add a view, not a column:

```sql
create view public.donation_outcomes as
select d.id, d.status,
       e.reason, e.reason_note, e.created_at as outcome_at
from public.donations d
left join lateral (
  select * from public.donation_events
  where donation_id = d.id and to_status = d.status
  order by created_at desc limit 1
) e on true;
```

**RPC signature change — gotcha.** `transition_donation` is currently:

```sql
transition_donation(p_id uuid, p_to donation_status, p_note text default null, p_volunteer uuid default null)
```

Adding `p_reason failure_reason default null` via `create or replace` does **not** replace it — it creates a second overload, and PostgREST will then be ambiguous about which to call. The migration must `drop function public.transition_donation(uuid, donation_status, text, uuid);` first, then create the five-argument version. Enforce in the RPC body: transitions to `cancelled`, `expired` or `rejected` require `p_reason is not null`.

### 7.5 `0012_rescueability.sql` — decision support, as a view

See §10. Implemented as a function over current time, not a stored column — a stored score is wrong one minute after it is written.

### 7.6 App-side changes

| File | Change |
|---|---|
| `src/components/DonationForm.tsx` | `required` on `prepared_at` when cooked (`:97`); add batch no., temperature, perishable, not-previously-served tick |
| `src/lib/actions.ts` | Carry the new fields (`:49–55`, `:90`, `:105–115`); stop writing `prepared_at: null` for cooked food |
| `src/components/DonationActions.tsx` | "Reject food" action with a required reason picker |
| `src/components/QRShareCard.tsx`, `src/app/trace/[id]/page.tsx` | Render all five reg 6(3) label fields; add a print stylesheet so the passport can be attached to the container |
| `src/components/RescueBoard.tsx` | Show the Rescueability band (§10) |
| `src/components/StatusBadge.tsx`, `TraceTimeline.tsx` | Handle `rejected` |
| `src/app/donations/new/page.tsx` | Validate against `pilot_config` (notice, hours, minimum servings, radius) |
| New: `src/app/admin/pilot/page.tsx` | Admin screen to edit `pilot_config` and export the Schedule-II record |

### 7.7 Leave untouched

- `0002_rls.sql` — all RLS policies. Working and verified.
- `0006_insert_guard.sql`, `0007_privilege_guards.sql` — the three fixed privilege holes stay fixed.
- `0005_expiry.sql` — the sweeper's deliberate scope (`available`/`claimed` only, documented at `:10–14`) is correct and should not change. A volunteer already en route is a human decision, not a cron job.
- The RPC + trigger architecture. The door-and-wall design is the project's strongest technical idea; new states go *through* it, not around it.
- All 17 existing components, the auth flow, the theme system.

**One deliberate reduction, not an addition:** `donations_public` is granted to `anon` as well as `authenticated` (`0002_rls.sql`). In a one-NGO pilot, anonymous access to the board serves no purpose and carries the entire outside-adversary surface that the location-masking work is about. Revoking the `anon` grant for the pilot removes that surface in one line, and lets the geomasking redesign land in Phase 6 on its own schedule rather than blocking Phase 1.

---

## 8. Onboarding

### 8.1 NGO verification checklist

`ngos.verification_status` already exists with `pending/verified/rejected`, and `0007_privilege_guards.sql` already prevents an NGO from verifying itself. What is missing is *what verification means*. The admin screen must record each item, not just flip a flag:

| Item | Driver |
|---|---|
| Organisation legal name and registration number | `ngos.registration_no` exists |
| FSSAI registration or licence number, **or** written confirmation of why none is required | reg 5(1) |
| Contact person and phone | exists |
| Operating address, confirmed by visit | exists |
| Service area / radius | → `pilot_config` |
| Transport capability | reg 5(2) |
| Storage and reheating capability | reg 5(2) |
| Who is authorised to accept donations on the NGO's behalf | not captured today |
| Signed pilot SOP | §5.4 |

> **Do not hardcode every document as universally mandatory in the UI.** NGO legal status varies — trust, society, Section 8 company, temple committee — and so does whether an FSSAI registration is required at their scale. Model this as a checklist with per-item "confirmed / not applicable / pending" plus a note, not as nine `NOT NULL` columns. Forcing a document that does not exist pushes people into entering fake values.

### 8.2 Donor onboarding (3–5 donors)

Fields: name, contact, FSSAI registration/licence number, location, usual food types, typical surplus quantity, typical surplus time, pickup window.

The last two are the interesting ones. Record each donor's **usual surplus pattern** as free text during onboarding:

> Restaurant A — usually 20–40 meals, between 21:30 and 22:30, mostly rice + dal + vegetables.

After two weeks the recorded donations will either confirm or contradict that. Both outcomes are findings. The pattern data is also what any future prediction feature would need — but that feature is Phase 8+, not now.

### 8.3 Volunteer onboarding (3–5 volunteers)

Keep it to what the pilot and the law actually require. `volunteers` already has `vehicle_type`, `service_radius_km`, `is_available`.

Add only: **hygiene-training confirmation** (`hygiene_training_at`, Sch-I 2(11)) and availability windows. No KYC, no 50 fields, no document upload. A volunteer who cannot sign up in two minutes will not sign up.

---

## 9. Failure taxonomy — "Rescue Failed, and why"

`expired ❌` is not a finding. A closed list of reasons is.

| Reason | When it applies |
|---|---|
| `no_volunteer` | Nobody available in the window |
| `ngo_capacity_full` | NGO at `daily_capacity` |
| `donor_cancelled` | Donor withdrew |
| `pickup_too_far` | Beyond `service_radius_km` |
| `insufficient_time` | Not enough time before `best_before` |
| `food_unsafe` | Refused on inspection — Sch-I 2(4) |
| `food_below_minimum` | Under `min_servings` |
| `donor_unreachable` | No contact at pickup |
| `ngo_unreachable` | No contact at handover |
| `outside_operating_hours` | Outside the NGO's hours |
| `other` | Requires `reason_note` |

**Why a closed enum rather than free text:** `donation_events.note` is already free text (`0001_schema.sql:121`). Free text cannot produce the sentence the research paper needs — *"42% of failed rescues happened because no volunteer was available after 21:00"* — because every operator phrases it differently. A closed list with `other` + mandatory note keeps the escape hatch while making the common cases countable. Review the `other` entries in Phase 5 and promote any recurring one into the enum.

---

## 10. Rescueability Score

Not "food available" but *can this food realistically be rescued in time?* No ML — a transparent weighted function that can be explained to an NGO in one sentence.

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

Three honest caveats to state wherever the score appears:

1. **The weights are a guess until Phase 5.** Calibrating them against 20–30 real outcomes is one of the pilot's deliverables. Shipping them as if they were measured would be the same mistake as claiming the system reduces food waste before measuring it.
2. **The hard gate is the useful part.** Even uncalibrated, `slack <= 0 → 0` correctly refuses to advertise food that cannot physically be collected in time. That alone is worth shipping.
3. **The score is a location side-channel — publish the band, not the number.** `score` is a function of `distance_km`. A recipient who knows their own coordinates can invert a published 0–100 score to recover the distance to the donation, and distance-from-a-known-point narrows the donation's true location far more than the rounded coordinate does. Pre-claim, therefore: publish only the three-value band, and compute `distance_km` from the **masked** coordinate in `donations_public`, never the true one. Post-claim the exact address is already disclosed to that NGO, so the full number is fine there. This interacts directly with the paper's §4 — a privacy-motivated masking of coordinates is undone by a convenience feature computed from them.

---

## 11. Data to collect — and what not to

Collect: everything in Schedule-II (§3.3), every state transition with actor and timestamp (already automatic), structured failure reasons, Rescueability at claim time, distances, and volunteer response latency.

**Do not collect:** beneficiary names, photographs of beneficiaries, caste or religion, or individual-level recipient data. Schedule-II(11) asks for the *area* where food is distributed, not who ate it. The NGO's own beneficiary records are the NGO's, not the platform's.

There is a genuine tension here, carried over from the paper's §7.3: data minimisation argues for keeping less, while the due-diligence defence argues for keeping enough to prove the donor acted carefully. The resolution for the pilot: keep the full Schedule-II record for the statutory retention period, keep the complete transition audit trail, and keep nothing about identifiable beneficiaries. Write the retention period into the SOP rather than leaving it implicit.

---

## 12. Pilot metrics — the table the paper needs

Filled in Phase 4 from real data. Until then every cell stays empty; no projections, no estimates.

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
| Median pickup distance | donor ↔ NGO |
| Servings offered vs. delivered | `servings_estimate` vs `deliveries.servings_delivered` |
| Failure reason distribution | `donation_outcomes.reason` |
| Success rate by hour of day | `created_at` × outcome |
| Volunteer response latency | assignment → `picked_up` |
| Rescueability at claim vs. actual outcome | **the score's validation** |
| Schedule-II field coverage | how often each legally required field was actually filled |

The last two rows are what make this a results paper rather than a proposal. The paper's claim becomes:

> *"In a controlled single-city pilot, X of Y donation attempts completed, with the following failure distribution…"*

instead of *"our proposed system can reduce food waste."* The second sentence is unfalsifiable; the first is a result.

---

## 13. Build order

Ordered so that each step is independently useful and nothing is blocked on the NGO replying.

1. `0009_compliance.sql` — the `prepared_at` constraint and the three Schedule-II fields. Pure compliance, needs no interview input.
2. `0010a` + `0010b` — the `rejected` state. The most important change; independent of the NGO.
3. `0011_failure_reason.sql` + the RPC signature replacement.
4. Revoke the `anon` grant on `donations_public`.
5. Passport / label rendering with a print stylesheet (§6).
6. `0008_pilot_config.sql` — **after** the interview, so the defaults are real values.
7. `0012_rescueability.sql` + the band in `RescueBoard`.
8. Admin pilot screen + Schedule-II export.
9. Donor/volunteer form changes for the new fields.

Steps 1–5 can start immediately. Step 6 waits on Phase 0b by design.

---

## 14. Risks and open decisions

| Risk | Mitigation |
|---|---|
| No NGO agrees | Contact 12–15, not 2. Temple/langar kitchens are the most likely yes. |
| NGO agrees but drops out mid-pilot | Shadow mode means their process is undisturbed, which is the main reason people drop out. |
| Fewer than 20 donations in Phase 3 | 8-week window with 3–5 donors; report the real N and widen the window rather than padding the number. |
| Platform turns out to be an FBO | Longest-lead item. Start the practitioner conversation in Phase 0a, not Phase 6. |
| Temperature field goes unfilled | Report coverage honestly; nullable by design (§7.2). |
| Rescueability weights never get calibrated | Ship the hard gate first; the weighted score is explicitly provisional. |

**Open decisions for review:**

1. Which city. Determines the NGO shortlist and nothing else in this plan.
2. Whether `food_temp_c` should be nullable (recommended) or mandatory.
3. Whether the Schedule-II export belongs in the app or as a periodic CSV the NGO keeps.
4. Retention period for the Schedule-II record — needs the practitioner's input.
5. Whether to attempt live mode (Phase 7) within this runway at all, or close the project at Phase 6 with shadow-mode results. Phase 6 alone is a publishable result.

---

## 15. Verification

Per change:

- **Compliance constraint:** attempt to insert a cooked donation with `prepared_at = null`; expect rejection. Then via the API with a raw POST, confirming the constraint holds below the application layer.
- **`rejected` state:** walk a donation to `picked_up`, call `transition_donation(..., 'rejected', p_reason => 'food_unsafe')`; expect success. Repeat with `p_reason => null`; expect rejection. Attempt `rejected → completed`; expect the trigger to refuse. Attempt the illegal edge with a direct `UPDATE` to confirm the trigger, not just the RPC, blocks it.
- **Failure reason:** confirm `donation_outcomes` reports the terminal reason for each of `cancelled`, `expired`, `rejected`.
- **RPC overload:** after the drop-and-recreate, `select proname, pronargs from pg_proc where proname = 'transition_donation'` must return exactly one row.
- **`anon` revocation:** query `donations_public` with the anon key; expect zero rows or a permission error. The existing e2e suite uses the anon key, so it will catch this — expect to update those assertions deliberately.
- **Rescueability:** unit-test the hard gate (`slack <= 0 → 0`) and confirm the pre-claim band is computed from the masked coordinate, not the true one.
- **Full suite:** `npx tsc --noEmit`, `npm run build`, and the 27-test e2e suite must stay green. The `anon` revocation and the new mandatory fields will require deliberate test updates; nothing else should move.

End-to-end: post a donation as a donor, claim it as the NGO, assign a volunteer, mark picked up, reject it with a reason, and confirm the Schedule-II export contains all twelve fields with the rejection recorded.
