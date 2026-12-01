# Food4All deployment status — 31 October 2026

## Hosting

- Vercel account/team: `sparrow-07`; project: `food4all`.
- Latest successful deployment: `dpl_6eNnzZYiHv3QVNR3zYFGRabwsW8t`.
- Production deployment was READY; `https://food4all.tech/` was opened successfully on 31 October.
- Vercel verified the root domain and both A records: `216.198.79.1`, `64.29.17.1`.
- `www.food4all.tech` is attached but still needs CNAME `246ae53f43883c61.vercel-dns-017.com` at Namify.
- Source was uploaded from the local checkout with the official CLI. GitHub automatic deployment is not connected; local changes have not been committed/pushed by this deployment work.
- Production environment includes the existing public Supabase URL/anon key and `NEXT_PUBLIC_SITE_URL=https://food4all.tech`. No service-role key was uploaded.

## Existing database: recovery pending

- Correct Supabase organization: `FOOD4ALL`, reference `vbrvrfrphxrmbipxxaos`.
- Correct project: `FOOD4all`, reference `eudvlyavisehccxtbddd`.
- This matches local configuration and the connection configured in Vercel. A different Gmail/account for Supabase is fine.
- The project was paused. Resume was requested and accepted on 31 October. Latest dashboard status: `Coming up...`; Connect/Database/Authentication/Storage controls remained disabled.
- SELECT-only catalog inspection during recovery did not yet show the application's public tables; `storage.buckets` was not available. Do not infer permanent data loss from an incomplete restore.
- The public aggregate endpoint responded HTTP 404 / `PGRST202` (function `public.public_impact` absent from schema cache). Homepage displays an unavailable-data notice.
- No schema migrations, resets, seeds, user creation, or credential changes were performed during this check.
- Wait for project health to become active before auditing the recovered schema against migrations `0001` through `0020`. Do not run the entire migration/seed set blindly over an existing project.

## Access configuration

- Website public signup form was replaced with invitation information.
- Login and middleware check the assigned admin profile; non-admin website sessions are rejected for the current pilot. Existing admin passwords were not changed.
- Production build and type checks passed. Browser/HTTP testing of the local server was blocked by local networking permissions; public homepage was checked instead.
- Supabase Auth's global public-signup setting and production redirect settings remain unverified/unmodified until the correct project finishes recovery. Website restrictions alone do not disable direct Supabase signup API calls.
- A full authenticated production workflow has not been verified.

## Registrar

- Previous dashboard check confirmed domain expiry 30 October 2027 and Auto-Renew Disabled.
- Current Namify session has expired; sign-in is needed to finish the `www` record.

## Next steps

1. Confirm Supabase recovery has finished, then inspect tables, policies, functions, storage and existing users without resetting them.
2. Apply only genuinely missing, reviewed changes; keep the existing admin account and password.
3. Configure Supabase production Site URL/redirects and disable public signup for the invitation-only pilot.
4. Add/verify the remaining `www` DNS record and canonical redirect.
5. Verify admin login and production workflows; retain evidence of the results.

## Published update — 1 November 2026

- Production deployment: dpl_41Jvkh8sELq6Wda4cyrwzr8YguyN (READY).
- Canonical alias: https://food4all.tech
- Includes the scroll-driven muted video hero, smooth scroll/seeking, and three journey card images.
- Public HTTP verification: homepage 200 with the new hero and all three image references; video, all three WebP assets, login and donations routes returned 200.
- This verifies publication and asset availability; no authenticated workflow was tested in this release.
- Uploaded from the existing local checkout using the official Vercel CLI; no GitHub push performed.

## Responsive media update — 1 November 2026

- Mobile hero separates heading, full landscape video, caption and action into rows; sticky offset measures actual navigation height.
- Dedicated 1920x1080 mobile source and 3840x2160 desktop source encoded from the user's original 1031.mp4; source Flow footage was originally 1080p, so the 4K export cannot add native detail.
- Workflow cards use 800/1600 responsive WebP stills from original generated reference images rather than compressed video grabs.
- Local viewport checks: 390x844 and 1440x900, no horizontal overflow, correct mobile/desktop source chosen. Typecheck and final production build passed.
- Published responsive update: dpl_HaDwmBoQE9gViEuQbAEXhUFTb3Wo, READY, canonical food4all.tech.
- Live verification: mobile video decoded at 1920x1080 (readyState 4); 390px and 320px checks had no horizontal overflow; 320x568 stage content fits its height. Desktop source decoded at 3840x2160 locally. Live video/image assets, login and donations endpoints returned HTTP 200.
- Live mobile screenshot: artifacts/mobile-live-hq.png.

## Full 60fps film — 1 November 2026

- User approved the 3-second interpolation sample and requested the complete treatment on the main website.
- Generated the entire film with motion-compensated 24-to-60fps interpolation, matching the approved sample. Overlapping render windows avoid introducing optical-flow seams at partition boundaries.
- Normalized packet timestamps to exact constant 60fps after joining windows.
- Desktop: 1920x1080, 732 frames / 12.2s, 54.3 MB. Mobile: 1280x720, 732 frames / 12.2s, 25.6 MB. Both muted and independently seekable (all I-frames).
- Verified every frame decodes; contact sheet inspected across 3s/6s/9s boundaries and ending. Verification recorded in artifacts/flow-video-edit/60fps-release-verification.json.
- Hero seek requests now target the 60fps frame grid; no overlapping decoder seeks. Actual display performance still depends on browser/device/network.
- Local browser verified forward and reverse scroll, correct mobile source at 390px, readyState 4 and no horizontal overflow. Typecheck and production build passed.
- Published full 60fps release: dpl_EdkKVtjDnqzP7cZEDmQuuEJEV98K (READY), canonical https://food4all.tech.
- Live homepage contains both new 60fps sources; both MP4 URLs, login and donations returned HTTP 200. Live mobile browser reports 12.2s duration and selects the optimized mobile source, with no horizontal overflow.
- Release screenshot: artifacts/60fps-live-mobile.png.

## Hosted-only loading fix — 1 November 2026

- Published isolated release artifacts/hosted-loading-release, deployment dpl_5tTrT2QJ69Hiho9riJcZ9YXwTjbf (READY), alias https://food4all.tech.
- Preserved the production FOOD TO LIFE hero. Local Food Passport source and separate online experiment preview were not changed.
- Added high-priority poster, nonblocking film loading status with buffered percentage, explore link, 10-second initial-data fallback, media-error fallback and reduced-motion static layout.
- Optimized all-I-frame 60fps film: desktop 25,170,452 bytes (1080p); mobile 8,344,641 bytes (960x540). Both fully decoded without errors. Smaller files trade some image detail for faster delivery; no guaranteed load-time/FPS claim.
- Clean production build including type validation passed. Browser verified desktop decoder readyState 4, reduced-motion fallback, and 390px mobile source/layout without horizontal overflow. This browser has reduced motion enabled, so animated scroll performance was not measured.
- Public HTTP check: homepage/login/donations 200, optimized video range requests 206, loader present, experimental Passport absent. No authenticated workflow or artificial slow-network test performed.
- Evidence: artifacts/hosted-loading-verification.json, hosted-loading-live-check.json, hosted-loading-live.png.
- Future production edits should start from this isolated release or deliberately port its hero loading fix; the primary src directory remains the local experiment.

## Reduced-motion correction — 1 November 2026

- Fixed inaccessible paused-poster state by adding an explicit Enable scroll film button. The OS preference remains untouched; opting in reinitializes the scroll controller and reveals the video. Error/timeout fallback can also be retried.
- Deployment dpl_8dAr8SF5jqXV8ZNw1yuDbf7SoAFp READY, https://food4all.tech. Local experiment unchanged.
- Build/type validation passed. Actual reduced-motion browser verified initial button, desktop forward/reverse scrubbing, mobile source/visible film/no overflow. Live domain verified click + scroll advances video to 3.866666s and chapter 2.
- Evidence: artifacts/hosted-motion-opt-in-verification.json, artifacts/hosted-motion-enable-live.png.

## Production restored at user request — 1 November 2026

- Restored original deployment dpl_EdkKVtjDnqzP7cZEDmQuuEJEV98K to food4all.tech using Vercel promote. Both loading-related releases were removed from production.
- Public homepage HTTP 200; original desktop/mobile 60fps sources present, new loading indicator and stream sources absent.
- Local experiment and separate preview unchanged. Isolated artifacts/hosted-loading-release is rejected work and must not be redeployed without a new request.

## Landing update — 17 November 2026

- Production deployment: dpl_6UeoGhvPrrgX815Fepfy2McteafK, promoted to food4all.tech.
- Includes local globe loading hero, scroll film and redesigned mission, illustrative batch passport and partner action sections. Release staged in artifacts/production-landing-release.
- Vercel build succeeded; public homepage and film loading verified; login, donations and impact returned HTTP 200. Authenticated workflows were not tested. No database migrations applied.

