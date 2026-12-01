# Local experiment 02: every meal has a passport

Local only. No production deployment is authorized by this experiment.

Direction: make QR batch traceability the visual identity. A large editorial headline and framed 60fps film sit beside a cream paper passport. Packed/Collected/Served controls reveal source, collecting organisation or distribution area, with a sample record and explicitly illustrative counts.

Interactions: Preview QR plays a short scan effect and opens the Served state; stage buttons explore the chain; Follow the film returns the card to scroll control. The standalone /passport-demo route provides a read-only example. All names, times, counts and places are fictional examples, not live impact or independently verified deliveries. No Supabase writes or account changes occur.

QR: generated offline into public/images/passport-demo-qr.svg, targeting http://localhost:3028/passport-demo for this local desktop experiment. A phone cannot resolve another computer's localhost; this QR asset must be regenerated for an accessible host before any future release.

Previous role-first experiment files are preserved in artifacts/experiments/01-role-first. The RescueEntry component remains available but is not used by the current hero.

Source detail: existing Google Flow film retained. No new video service/plugin required. Added demo components/CSS and a local demo page; authentication, donation flows and existing trace pages remain untouched.

Validation completed: typecheck and final production build passed. Visual review at 1440x900 and 1280x720; short-laptop passport bottom measured 692px within 720px viewport. Mobile 390px/320px layouts had no horizontal overflow. QR preview opens Served state, showing area/servings/people reached; keyboard stage selection works. The full demo route opens and carries the fictional-batch notice. Screenshots: artifacts/experiment-02-desktop.png and artifacts/experiment-02-mobile.png. No production deployment performed.

Separate online preview requested and authorized after local review: https://food4all-mi1tjwn70-sparrow-07.vercel.app (dpl_9fikXz8GchPp4eJJNzwz3Jhj7vQ3). This is a Preview deployment, not a Production promotion. Vercel authentication protection remains enabled. Only the existing public Supabase URL/anon key were configured for the Preview environment; Production variables were not edited. The preview uses the existing backend connection; no database records were written during preview setup. Verified HTTP 200 through authenticated CLI. The QR SVG still targets the documented local demo URL.
