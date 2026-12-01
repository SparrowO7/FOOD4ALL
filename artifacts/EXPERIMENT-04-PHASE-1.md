# Local frontend Phase 1 — 12 November 2026

Scope: tasks 1–3 only, following FRONTEND_PLAN.md. Production food4all.tech and the separate online preview are unchanged. No auth, route, API contract, RLS, schema or database query changes in this frontend pass.

## Task 1 — globe hero

Ported the supplied C:/Users/Harsh Tiwari/food4all-landing/main.js scene into a lazy Next client component. Preserved the local homepage headline, action and brand typography/palette. Three.js globe, stylized India-facing geography, donor/NGO/people nodes, pulse rings, route travelers, low-poly food, stars, pointer parallax and scroll camera. Legend explicitly calls it an illustrative network, not live locations.

DPR <=1.5, fewer nodes/stars/food on mobile or <=4-core devices. Reduced motion produces a static frame. Intersection/visibility observers stop render scheduling; clean unmount disposes resources. The older video/Passport source remains available for restoration but is no longer mounted in this experiment.

## Task 2 — impact ledger

Existing public_impact RPC unchanged. Five recorded metrics, shared CountUp component, completed/expired bar with count labels and zero-total state, dedicated missed-handovers panel, plain loading-error copy. Removed developer notes. No per-donation/dated rows were previously fetched: timeline and chart deliberately skipped under the brief's no-backend-change rule.

## Task 3 — matched presentation

Home and impact use identical labels from impact-labels.ts and the existing public_impact RPC. In the local signed-out check both showed 152 servings, 1 NGO, 1 volunteer; impact also showed 4 completed, 6 expired. These are existing recorded totals that include historic demo tests; they are not evidence of real-world impact.

## Review and limits

- Final production build and TypeScript validation PASS after node-spacing and reduced-motion refinements.
- 1440x900 desktop and 375x812 mobile browser review, no horizontal overflow. Canvas is decorative/aria-hidden; original navigation/auth destinations retained. No browser console errors observed.
- Browser has reduced motion enabled: static globe rendered successfully. Continuous animation, count-up motion and actual frame rate are not measured in this environment. Reduced-motion scroll also keeps the camera static.
- Authenticated partner workflow wasn't rerun; access logic was not edited. No Lighthouse score claimed; that is Phase 3.
- No separate lint script/config exists. Next build performs its configured validation.
- Existing worktree contains extensive uncommitted app/security/design work. No commits were made that could include those unrelated edits; per-task source changes and the pre-phase home/impact snapshots are retained locally.

## Fidelity review

Supplied reference screenshot compared against implementation: globe/right vs copy/left composition retained; palette remapped to existing landing lime and dark green as requested; existing Archivo/headline copy retained rather than reference serif; floating food and wireframe visual retained; node distribution refined for clarity; stacked mobile composition keeps text before globe. Ledger follows existing editorial numbering/brand colors. No generated raster substitute was used for the 3D scene.

Snapshots: artifacts/experiments/04-globe-baseline. Screenshots: artifacts/phase1-hero-desktop.png, phase1-hero-mobile.png, phase1-impact-desktop.png, phase1-impact-mobile.png.

Phase 2 and Phase 3 are not started; the brief requests one phase at a time.
