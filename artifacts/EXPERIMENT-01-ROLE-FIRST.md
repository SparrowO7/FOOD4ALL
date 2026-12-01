# Local experiment 01: role-first cinematic hero

Status: local only. Do not deploy without an explicit new user request.

Observation: the existing hero leads with a film and one donor CTA. NGO visitors have no equally clear entry point, and the invitation-only pilot is explained after navigating away.

One change: replace the overlaid headline/CTA with a split-screen role selector beside the existing scroll film. Selecting donor or NGO changes the headline, preparation checklist, process and onboarding CTA. The current admin-only pilot restriction is visible before clicking.

Hypothesis: choosing a relevant role and understanding eligibility before navigation will improve onboarding intent and reduce dead-end clicks. No conversion improvement has been measured or claimed; no tracking was introduced.

Scope: RescueEntry.tsx, its placement in VideoHero.tsx, and scoped video-hero.css styles. Existing authentication and database permissions stay in force. No lead form or account creation is simulated.

Review: try both role buttons with mouse and keyboard, check the resulting onboarding destination, and compare desktop/mobile layout. The original hero can be restored by replacing RescueEntry with the prior film-copy markup and removing the EXPERIMENT 01 CSS block.

Validation completed: typecheck and production build passed. Browser review at desktop and 390px mobile; no horizontal overflow. NGO selection verified with mouse and Enter key, updating the heading, three steps and readiness text. Onboarding CTA navigates to the existing invitation-only page. No deployment was run. Screenshots: experiment-01-desktop.png and experiment-01-mobile.png.
