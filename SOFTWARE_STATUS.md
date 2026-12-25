# Current software readiness — 22 December 2026

Everything below the line is the earlier 4 November record. Where the two differ, this section is current.

## Checked today (local only)

- Typecheck and production build pass; the mobile web bundle builds.
- 70 local checks pass: database security 38, direct NGO 18, vegetarian 6, photo field and QR 8. They apply every migration through 0023 on an isolated test database.
- Fixed: the three database test scripts did not create `service_role`, so they stopped at migration 0023.
- Fixed: phones can now offer the gallery as well as the camera for food and handover photos.
- npm audit: website 0. Mobile runtime dependencies 0; 7 remain in the mobile build tooling (`@capacitor/cli` chain). The only offered fix is a breaking downgrade, so it was not applied.

## Not checked today

- Hosted database and live site. The commit for 0023 says it was applied and verified there; this review did not confirm it.
- Signed-in donor to NGO to QR flow on staging, and the APK on a real phone.
- The APK was not rebuilt after the mobile dependency update.

## Still open

- Donor/NGO enrolment decision (admin-only access is intentional for now), a pilot NGO, expiry scheduling, backup/restore and monitoring.

---

# Current software readiness — 4 November 2026

Status: NOT yet ready to call the complete software finished. Continue software work before onboarding external lawns/NGOs. No production or hosted database changes were made during this review.

## Completed in this local review

- Fixed food/proof photo preparation races: an old resize cannot replace a newer selection or a cleared field. Preparing photos block form submission; errors release the guard. Donation saves show pending state.
- Public trace now resolves private proof paths through existing policy-checked signed URLs; unauthorized viewers do not receive proof URLs.
- Admin NGO review updates only pending rows, avoiding stale review overwrites.
- Added migration `0021_public_distribution_trace.sql` and a completed-batch QR summary: receiving NGO, distribution area, reported servings/people, and timestamp. It returns no private notes, images, personal contacts or raw delivery rows. This migration has NOT been applied to hosted Supabase.
- Rechecked local database security, direct NGO lifecycle, vegetarian restriction, mobile QR parsing and photo races: 70 checks passed (38 + 18 + 6 + 3 + 5).
- Mobile web production build passed. This does not rebuild or physically verify the installed APK.
- Isolated browser photo-field check: preparation status/save guard and final preview/ready state observed. At 390px the diagnostic page had no horizontal overflow. Signed-in full application form/trace rendering remains unverified.

## Remaining gates before an external pilot

1. Partner access: website and APK intentionally allow only admins under the user's earlier instruction. Donor/NGO access requires a deliberate company-approved enrollment/activation flow before they can use a real pilot. Do not remove these restrictions automatically.
2. Test the complete signed-in donor -> NGO -> collection -> distribution -> QR flow against a dedicated staging database, including media policies, expired batches, simultaneous claims and interrupted/retried requests. Historical hosted tests are not fresh evidence for the current release.
3. Apply reviewed outstanding migrations to the intended environment and deploy matching code only when explicitly authorized. Keep the restored production homepage; local design experiments and rejected loading changes must not be published with workflow fixes.
4. Check the latest APK on a real phone: printed QR scanning, camera permissions, deep links, gallery and network interruptions. Rebuild/sign the APK when relevant mobile changes are ready.
5. Verify production signup restriction, redirects, expiry scheduling, backup/restore and error monitoring. Separate known demo/test activity from real impact reporting without deleting historical data blindly.
6. Keep dependency/security checks in the release process; the local patch and audit are now complete (see below).

## Final validation

- Final website production build, including TypeScript validation: PASS (Next.js 15.5.29).
- Final `npm test`: PASS, 70 local checks.
- Full website `npm audit`: 0 known vulnerabilities after patching Next.js, PostCSS, source-map-js and the compatible CSS selector parser. Mobile runtime audit: 0 known vulnerabilities. This is not a native Android/Maven audit and does not prove the absence of all security issues.
- `npm run build --prefix mobile`: PASS before the dependency-only root update; no mobile application source changed in this round.
- Evidence: `artifacts/software-audit-runtime.json` (before), `artifacts/software-audit-final.json`, `artifacts/software-audit-mobile-final.json`. Photo regression suite: `scripts/photo-field-test.cjs`.
- Confirmed fixes are LOCAL. Production remains on the original restored deployment; no hosted Supabase migration, new accounts, messages, real donations or impact-count changes were performed.
- The complete signed-in browser workflow, new public-summary rendered states with staging data, current APK physical scan and production operational gates remain unverified.

---

# Software hardening checkpoint — 17 October 2026

> Latest update — 18 October 2026: Food4All India branding is applied to website/app screens, titles, Android launcher and QR labels. Admin-enabled APK 0.2.0 is `artifacts/Food4All-India-Pilot-0.2.0.apk`; see `mobile/VERIFICATION.md` for exact checks and remaining physical-phone testing.

> Android update — 18 October 2026: an installable debug-signed pilot APK now exists in `artifacts/Food4All-Pilot-0.1.0.apk`, with bundled mobile screens and shared Supabase data. Build, signature, emulator installation and native deep-link cold launch passed. Current mobile scope and remaining physical-phone checks are documented in `mobile/README.md` and `mobile/VERIFICATION.md`. The checkpoint below is historical; subsequent photo and direct-NGO workflow changes are covered by `SUPABASE_VERIFICATION.md` and `DIRECT_NGO_WORKFLOW.md`.

## Implemented locally
- Migration 0015 restricts raw donation rows and volunteer locations; masked discovery explicitly permits signed-in available listings and volunteer claimed pickups.
- Participant register remains usable by the claiming NGO, including donor profile fields; unrelated viewers see no rows.
- NULL-safe transition/outcome authorization; only claiming NGO assigns; NGO verification required before claiming; available volunteer and pickup window checked.
- Prevent direct lifecycle/assignment/outcome updates, self-issued profile verification and prefilled outcome attribution.
- Revoke default PUBLIC access to the expiry sweeper. Anonymous trace excludes operator notes.
- Actual servings/handover form; NGO completion requires delivery record. Wrong-NGO delivery insert rejected.
- Fix browser-local date conversion, unchecked cooked checkbox, invalid date/number input, zero-row edit false success and transition network-error busy state.
- Volunteer dashboard now lists claimed pickups.

## Verification
- npm run test:db: 31 checks on isolated PGlite PostgreSQL, applying all migrations with role-switched RLS checks. Supabase auth is stubbed; pgcrypto omitted because UUID generation is built in. No hosted data touched.
- npm run typecheck passed; final npm run build passed.
- Local production browser smoke: homepage and login render; login at 390px checked with no horizontal overflow.
- Hosted e2e script fixture/order updated, but NOT executed. It creates real test rows/accounts; use a dedicated staging project.

## Deployment and remaining work
0015 has NOT been applied to hosted Supabase. No management connector, database connection credentials, or signed-in dashboard is available in this session. Apply unapplied migrations in order using supabase/README.md, then deploy matching application code and run hosted end-to-end checks. Do not describe hosted security issues as fixed until this is done.

Not yet production-ready: full signed-in browser/mobile lifecycle, hosted concurrency and failure recovery, secure photo upload, notifications, admin verification UI, real NGO pilot, dependency vulnerability triage (npm install reported 3 moderate/7 high), backups/operational checks. Verification enforcement currently uses the SQL/dashboard admin route. Delivery records are volunteer-reported and NGO-confirmed; photos are not implemented by this patch.

Existing user changes and research files were preserved. No commit or deployment made.

## 22 Dec 2026: Food4All carries the food (local only)
- Pilot route: NGO claims → admin confirms pickup from the lawn → NGO confirms receipt → NGO records distribution. Each step stores its own time in `donation_events`. The older direct NGO collection route still works.
- Status-change notifications also go to every admin, never to the person who made the change.
- Files: migration `0024_carried_delivery.sql`, `NgoDistribution.tsx`, `TraceTimeline.tsx`, donation, trace and dashboard pages, `mobile/src/main.tsx`.
- Verified: 22 new database checks (`scripts/carried-delivery-test.mjs`), full `npm test`, typecheck, website build, mobile web build. Screens not clicked through while signed in; APK not rebuilt.
- 0024 is NOT applied to hosted Supabase. Apply 0024 before deploying this code. Logins remain admin-only.
- Notifications appear on the website dashboard only; there is no phone push or mobile notification screen. Automatic expiry is not scheduled.
