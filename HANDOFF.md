# Food4All — Project Handoff

Context dump for an AI assistant picking this project up cold.
Last updated: 2026-10-03.

---

## 1. What it is

Nonprofit food-rescue platform for India. Restaurant publishes surplus food →
verified NGO claims it → volunteer picks up and delivers. Final-year B.Tech CS
project. Runs entirely on free tiers (₹0/month).

**Repo:** https://github.com/SparrowO7/FOOD4ALL (public, branch `main`)
**Local:** `C:\Users\Harsh Tiwari\Documents\ChatGPT\Food4all`
**Supabase project ref:** `eudvlyavisehccxtbddd` (deliberately NOT in any committed file)

---

## 2. The central design idea

> Business logic normally lives in backend code. Here it lives **inside the database**.

Donation lifecycle (9 states):

```
draft → available → claimed → pickup_scheduled → picked_up → delivered → completed
                                                    ↘ cancelled / expired
```

Enforced in Postgres **twice** — "the RPC is a door, the trigger is a wall":

1. **`transition_donation(p_id, p_to, p_note, p_volunteer)`** — a `SECURITY DEFINER`
   RPC, the *only* write path for `status`. Does: role check per target state →
   `select … for update` row lock (stops two NGOs claiming in the same ms) →
   freshness re-check (`best_before <= now()` guards on publish AND claim) →
   side-effect assignments → `update` + audit insert, one transaction.
2. **`trg_donations_transition_guard`** — a `BEFORE UPDATE` trigger that rejects
   illegal `status` edits even if someone reaches the table directly.

**RLS** scopes *rows* (not transitions). Signed-out visitors see only `available`
donations via the `donations_public` view: address/landmark nulled, coords
`round(lat, 2)` (6dp ≈ 11 cm → 2dp ≈ 1.1 km). `address_revealed` boolean lets
the UI be honest about it.

---

## 3. Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15.5 App Router + React 19 |
| DB / Auth / Storage | Supabase (Postgres + GoTrue + RLS) |
| Clients | `@supabase/ssr` ^0.5.2, `@supabase/supabase-js` ^2.47.10 |
| Styling | Tailwind 3.4 |
| TS | strict, `target: ES2022`, `moduleResolution: bundler`, `paths: {"@/*": ["./src/*"]}` |
| Maps | Leaflet 1.9 + OpenStreetMap tiles (no key, no billing) |
| Geocoding | Nominatim via own server-side proxy |
| Distance | Haversine (`src/lib/haversine.ts`, R = 6371) |
| Cron | pg_cron, `*/10 * * * *`, degrades gracefully if extension absent |
| Hosting | Vercel + Supabase free tiers |

---

## 4. Database — 7 migrations + 1 seed

Apply in order in the Supabase SQL editor. All idempotent. See `supabase/README.md`.

| File | Contents |
|---|---|
| `0001_schema.sql` | 6 enums, 6 tables, 6 indexes, `handle_new_user()` + `on_auth_user_created` |
| `0002_rls.sql` | `app_role()`, `is_admin()`, `can_see_exact()`; RLS on all tables; masked `donations_public` view (`security_invoker = on`) |
| `0003_state_machine.sql` | `is_valid_transition()` (immutable), the BEFORE UPDATE guard, the 108-line `transition_donation()` RPC, `impact_summary` view |
| `0004_fixes.sql` | Fix A: role sub-rows created at signup. Fix B: `public_impact()` definer fn so signed-out counters are real |
| `0005_expiry.sql` | `expire_stale_donations()` using `for update skip locked`; admin wrapper; pg_cron schedule |
| `0006_insert_guard.sql` | INSERT policy pinning `status = 'draft'` — closes impact fabrication |
| `0007_privilege_guards.sql` | Role allowlist clamp + `prevent_role_escalation()` + `prevent_self_verification()` triggers |
| `seed/demo_seed.sql` | 4 pre-confirmed demo accounts + 2 donations |

**6 tables:** `profiles` (1:1 with `auth.users`), `ngos`, `volunteers`,
`donations`, `donation_events` (append-only audit), `deliveries`.

Class Table Inheritance: `profiles` is the supertype, `ngos`/`volunteers` are
subtypes — so FKs can enforce role correctness
(`assigned_volunteer references volunteers(id)`).

UUID PKs, not serial — IDOR defence for publicly shared `/trace/<id>` links.

`donation_events.actor_id = NULL` means **system actor** (cron), not a person.

Every `SECURITY DEFINER` function has `set search_path = public` — search-path
hijack defence.

---

## 5. Seven security holes found and closed

| # | Hole | Fix |
|---|---|---|
| 1 | `signUp({data:{role:'admin'}})` created a real admin | role allowlist clamp in `handle_new_user()` (0007) |
| 2 | `update profiles set role='admin'` worked | BEFORE UPDATE trigger (0007) |
| 3 | NGO could set its own `verification_status` | BEFORE UPDATE trigger (0007) |
| 4 | Donor could insert an already-`completed` donation | INSERT policy (0006) |
| 5 | Signed-out impact counters read zero | `public_impact()` definer fn (0004) |
| 6 | Missing role sub-row broke first claim | sub-row at signup (0004) |
| 7 | Missing coordinate saved as `0` (Atlantic Ocean) | `parseCoord()` in `src/lib/actions.ts` |

**Key teaching point (strongest viva material):** holes 2 and 3 are *impossible*
to fix with an RLS policy. An UPDATE policy's `USING` sees OLD and `WITH CHECK`
sees NEW — never both. *"Edit your row but not this column"* is exactly an
OLD-vs-NEW comparison, so it needs a trigger.

Both triggers allow the change when `auth.uid() is null` — that's service role /
cron / SQL editor, which already bypass RLS, and it's how you grant the first admin.

Hole 7 detail: `Number(null) === 0`, `Number('') === 0`, and `isFinite(0) === true`,
so an absent coordinate passed validation and saved as `0,0`.

---

## 6. Frontend

**Routes:** `/`, `/donations`, `/donations/new`, `/donations/[id]`,
`/donations/[id]/edit`, `/dashboard`, `/impact`, `/profile`, `/trace/[id]`,
`/auth/login`, `/auth/signup`, `/auth/signout`, `/api/geocode`

**3 Supabase clients** (`src/lib/supabase/`): browser, server (cookie-bridged),
and a service-role one that returns `null` if the key is absent rather than crashing.

`middleware.ts` — cookie bridge; calls `await supabase.auth.getUser()` purely for
its token-refresh **side effect**.

`src/lib/actions.ts` — `'use server'`. `createDonation` always inserts
`status: 'draft' as const`. `transitionDonation` is the ONLY status path; it calls
the RPC then `revalidatePath` on 4 paths. "One road only" principle.

**15 components** in `src/components/`. The two newest:

- **`MapPicker.tsx`** — Leaflet + OSM. Debounced search (450 ms), "Use my
  location", click-to-place, draggable pin, reverse-geocode auto-fills the address.
  Vanilla Leaflet (not react-leaflet) imported *dynamically inside useEffect* so
  it never runs server-side. Default marker PNG replaced with an inline SVG
  `divIcon` because bundlers break Leaflet's relative icon paths.
- **`LocationMap.tsx`** — read-only map on the detail page. **Respects the privacy
  masking:** `revealed=true` → exact pin at street zoom; `revealed=false` → a
  dashed ~1.1 km circle and **no pin**, zoomed out. A sharp pin on rounded coords
  would look precise and would be a false claim.

**`src/app/api/geocode/route.ts`** — Nominatim proxy. Exists because (a) a browser
cannot set the policy-required `User-Agent` (forbidden header), (b) one shared
server-side gate can actually enforce 1 req/sec, (c) caching, (d) swappable later.
Modes: `?q=text` forward, `?lat=&lng=` reverse. Known limitation: the rate gate is
per-instance memory, so N concurrent serverless instances → N req/sec.

---

## 7. Verified state (all re-checked 2026-10-03)

| Check | Result |
|---|---|
| `node scripts/e2e-test.mjs` | **27 passed, 0 failed, 0 skipped** |
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | passes; shared bundle 103 kB; Leaflet in a lazy chunk |
| Routes `/`, `/donations`, `/impact`, `/auth/*` | 200 |
| `/donations/new` signed out | 307 |
| Geocode search / reverse / cache / `lat=999` | ✅ / ✅ / `cached:true` / 400 |

The e2e suite signs in with the **anon** key, never the service-role key —
the service key bypasses RLS and would make every assertion vacuously true.

Supabase dashboard: **"Confirm email" is OFF** (`mailer_autoconfirm: true`).
Needed because the free mailer allows ~2 emails/hour, which breaks a live demo.

---

## 8. Not done / known gaps

1. **Map never visually verified in a browser** — build/types/API all pass, but
   nobody has confirmed tiles actually paint. ← most immediate task
2. Photo upload is URL-only; no Supabase Storage bucket yet
3. No notifications (WhatsApp/email) — NGO must open the app to see new donations
4. `volunteers.total_pickups` is self-writable; cosmetic only (impact numbers come
   from `donations`/`deliveries`)
5. Nearest-pickup sorting is Haversine over a B-tree index — not a spatial index.
   PostGIS + GiST is correct beyond a few thousand rows
6. Geocode rate gate is per-instance (see §6)
7. `Food4All_Build_Notes.md` §12 still lists "no map exists" as gap #1 — **stale**,
   needs updating
8. No CI, no unit tests (only the e2e script)

---

## 9. Running it

```bash
npm install
cp .env.local.example .env.local   # fill NEXT_PUBLIC_SUPABASE_URL + ANON_KEY
npm run dev                        # http://localhost:3000
node scripts/e2e-test.mjs
```

Demo logins — one password for all four, kept private and not stored in this repo:
`demo.donor@food4all.dev`, `demo.ngo@food4all.dev`,
`demo.volunteer@food4all.dev`, `demo.admin@food4all.dev`

Note the `demo.` prefix — it's a real gotcha, the obvious guess is wrong.

---

## 10. Rules for whoever works on this next

- **`SUPABASE_SERVICE_ROLE_KEY` is secret.** Never print it, never share it, never
  put it in a test. It bypasses RLS. It is intentionally empty in `.env.local`
  (which is gitignored). The URL and anon key are public-by-design and safe.
- **Never add a second write path for `status`.** Everything goes through
  `transition_donation()`. That is the whole security model.
- **Write long files in small incremental chunks**, not one giant write — the
  user's usage limit is the binding constraint and a cut-off write costs a day.
- **Don't commit** unless asked.
- Documentation for the user is written in **Hinglish**; code comments and the
  public README are in English.

---

## 11. Other docs in the repo

| File | What |
|---|---|
| `README.md` | Public-facing; design idea, stack rationale, security table |
| `Food4All_Build_Notes.md` | **2083 lines.** The learning doc: 7 building blocks of any web app → 13 technology choices with options/chosen/why/best-if-paid → normalization + every table → state machine → RLS → the bug hunt → cost sheet → 12 viva Q&A → research-paper suggestion. Hinglish. |
| `Food4All_Phase1_Research.pdf/.docx` | Phase 1 research |
| `Food4All_Phase2_Architecture.md` | Phase 2 architecture |
| `supabase/README.md` | Migration apply order + 2 manual dashboard steps |
