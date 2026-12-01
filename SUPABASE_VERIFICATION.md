# Supabase verification — 18 October 2026

Project: Food4all (existing project; existing data preserved).

- Resumed the paused project in Supabase; dashboard reached Healthy.
- Post-restoration app connection returned the existing donation/impact data.
- Applied 0009/0010a separately, then 0010b through 0018 (workflow, privacy, notification, register and private storage support).
- 0018 freezes food-photo writes once a donor publishes a draft.
- Existing seeded donor/NGO/volunteer accounts authenticated successfully; no public sign-up/email setting changes made.
- Production build passed.
- Hosted scripts/e2e-test.mjs: 27 passed, 0 failed. This includes an actual donation through publish/claim/assignment/pickup/delivery/completion, audit and privilege guards, and expiry.
- Hosted scripts/media-smoke-test.mjs: 7 checks passed, including private upload, signed image download, unrelated draft-photo denial, NGO viewing while available, and published-photo overwrite denial.
- In-app browser donor sign-in and authenticated dashboard verified at http://localhost:3019.

Tests added labelled E2E/demo donation records and a sign-up privilege-test account. Those are test records, not evidence of real meals served. Existing impact totals include demo activity. No existing data was deleted or seeded over.

Remaining known issues outside this database setup: trace-page proof-image path signing, photo resize/submit race, interrupted frontend CSS work, and the local PGlite harness needs Supabase Storage stubs before its legacy suite can run with 0017+. Public launch and a real pilot remain separate work.

## Vegetarian-only pilot — 18 October 2026
- Applied 0020_vegetarian_only.sql to hosted Supabase; migration success confirmed.
- Non-veg removed from new-donation choices and browse filters. Discovery excludes non-veg rows.
- Database trigger rejects new non-veg records and blocks existing non-veg batches from moving forward; historical labels are preserved.
- Donor vegetarian-ingredient/separate-packing declaration is stored and required before draft publication. Old records are not falsely backfilled as confirmed.
- Vegetarian, vegan and Jain choices remain available.
- 6 policy tests and 15 direct NGO regression tests passed locally; production build and TypeScript passed. Updated local preview remains at port 3021.
- This is a donor declaration and software restriction, not independent verification of ingredients or kitchen separation.
