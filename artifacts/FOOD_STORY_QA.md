# Food4All scroll story — implementation and visual QA

Scope: homepage only. Existing content, section order, photographs, CTA destinations, authentication, routing, database and APK code were not changed by this task. Added scoped scene CSS, three media slots, and graphics dependencies.

Design source: user's three-chapter brief and linked openai-frontend-design skill. Built-in Image Gen produced artifacts/food-story-concept.png as an art-direction storyboard (scattered food → cupped hands → donor/NGO/plate handover → seed/tree). The generated scene is also the static fallback, compressed to public/images/food-story/storyboard.webp (109,934 bytes). The procedural WebGL rendition is intentionally simpler than the raster concept. No external model files or Draco payload are required.

Implementation: FoodStory delays importing the 3D scene, detects reduced motion / save-data / weak hardware / WebGL2, and provides an error boundary. HeroScene owns one fixed canvas; ScrollController attaches it to existing-page media slots and cleans up its Lenis/ScrollTrigger listeners on navigation. ParticleMorph uses 10,000 shader particles (5,000 on mobile). HandsOrb shares its anatomical surface with the sampled particle targets. SeedTree uses instanced recursive branches and leaf buds. Hidden/offscreen canvas rendering stops. Mobile uses DPR 1 and omits postprocessing; desktop DPR is capped at 1.5. React Three Fiber owns disposal of scene objects on unmount.

Real data: the existing public-impact query/counters are untouched. The tree has a clearly labelled illustrative leaf count and is not synchronized to those numbers. No invented impact counters were added.

Visual inspection: design reference and desktop screenshots inspected via view_image. Browser/IAB attachment initially returned browser.user unavailable, so Playwright with local headless Chrome was used for reproducible desktop (1440x1000), mobile (390x844), and reduced-motion QA. A fresh IAB localhost tab subsequently opened successfully.

Fidelity ledger:
- Copy: original heading, paragraph, kicker, navigation, CTAs and section order preserved. Added only requested handover labels and an explicit illustration caption; changed hero image credit to food-rescue story credit.
- Layout: left hero copy/right scene retained; mobile stacks the scene below the text. Existing story photograph and cards retained.
- Typography: inherited existing Archivo/Darker typography and heading sizing; no new font dependency.
- Palette: forest green stage, lime hope accents, amber food orb. Corrected over-bright orb and canopy after screenshot comparison.
- Framing: corrected canvas overlap with captions; hero canvas now follows the rounded frame and stops above the existing note.
- Motion: corrected shader uniform updates so the particle morph responds to scroll and particles disappear during later chapters. Matched particle/mesh orientation and accelerated the hero transition to complete while visible.
- Responsive/accessibility: no horizontal overflow at desktop/mobile widths; zero canvas with reduced-motion; semantic scene descriptions and visible static illustration.

Validation: production build and typecheck pass. Browser checks found zero page JavaScript errors. Public /auth/login and /donations returned HTTP 200 and no scene canvas. Full authenticated workflows were not exercised; no credentials changed. Lighthouse and physical low-end device FPS have not been measured; no score guarantee is claimed.

Dependency audit reported four findings in existing Next/PostCSS/source-map dependencies, outside this design change. No broad audit-fix or framework upgrade performed.

Preview: http://localhost:3026/ . Production food4all.tech is not redeployed by this task.

Final QA rerun after hand-angle/wrist changes: build passed; desktop one canvas/no overflow; mobile no overflow; reduced motion zero canvas; login and donations HTTP 200 with zero canvas; no page JavaScript errors. The procedural hands are intentionally stylized, not a photorealistic reproduction of the raster reference. The generated reference native dimensions are 2172x724; rendered UI checks used 1440x1000 and 390x844. Existing IAB localhost session has stale refresh-token messages; authenticated admin actions were not tested or changed. The final local server remains running on port 3026.
