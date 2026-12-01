# Local experiment 03: Dabbe Ka Safar

Local only; no Production or Vercel Preview deployment was requested for this revision.

## Implemented

- Warm cream/haldi/green visual system with expressive serif headings and Hindi/English switch (remembered locally).
- Six short story beats; desktop GSAP-pinned scroll sequence and Lenis for fine-pointer devices. Skip always leads to the pickup CTA. Frame timings follow the actions in the original edited film.
- Progressive 4-request frame loader; desktop 98 WebP frames (3,562,210 bytes), mobile 24 frames (375,272 bytes), plus a ~76 KB poster and QR asset. Frame counts and source quality differ intentionally from the separate 60fps video experiment to satisfy this experiment's transfer budget.
- Reduced-motion setting gives a static ending and CTA without pinning or loading the frame sequence. An explicit optional control can enable the animated preview.
- Primary CTA opens an accessible native dialog with a prefilled WhatsApp DEMO message, an actual QR for that same link, and an explicit contact-picker notice. No official recipient is configured; the user chooses their own test contact. The app does not send a message or record a pickup.
- Secondary sponsorship dialog: amount presets and a no-payment preview. No UPI ID, payment link or charge is simulated as successful.
- Demo Box Ledger with fictional Barki Saria entries, filters and expandable record details. No Supabase writes or live delivery claims.
- Trust section states that real centre/team photos are missing; AI frames are not presented as real trust/proof photographs. HTML notification is explicitly a preview and is never sent.
- Four browser-local events: story_beat_6, cta_click, whatsapp_open and skip_click. WhatsApp event is a handoff attempt, not proof an app opened. Last 100 events are retained without message contents, phone numbers or recipient identity; no external collector. Skipping the story does not count as reaching beat 6. No old-hero baseline or conversion lift is claimed.
- Fixed-height body was preventing sticky navigation from surviving the full scroll story; local experiment stylesheet lets the document grow. Compact-phone spacing added.

## Still required for a real pilot

Official WhatsApp contact, business messaging integration/consent and delivery notification implementation; verified UPI/payment arrangement; real NGO/centre/team information and authorized photos; a reviewed privacy-safe public ledger source; production analytics and a controlled baseline comparison.

## Previous experiment

Page and hero snapshot saved under artifacts/experiments/02-passport-final. The earlier standalone /passport-demo route remains available.

## Validation

Typecheck and production build passed after excluding archived experiment snapshots from application typechecking. Browser tested: Hindi/English switch, reduced-motion static ending, explicit animated opt-in, pinned 6-beat progress, forward progression to final CTA, skip reaching pickup section at ~130px, accessible WhatsApp composer with correct prefilled test link, sponsorship ₹100 preview stating no payment, ledger Collected filter and expanded details. No message was sent and no payment was made.

Desktop and 390px/320px phone layouts reviewed. At 320x568, final CTA and sample notification remained visible with no horizontal overflow; sticky navigation top measured 0 after the long story. The shortest layout has a small non-interactive lower-image overflow, but the CTA/notification are accessible and the always-visible skip/sticky CTA remain available.

Four events are wired; CTA, beat-6 and skip event counters were exercised locally. The external WhatsApp app launch was not automatically executed during QA. No old-hero baseline or real WhatsApp delivery integration is present.

Existing /#journey links are retained on the handling/trust section. Snapshots: artifacts/experiment-03-dabba-desktop.png and artifacts/experiment-03-dabba-mobile.png. The previous Vercel experiment and food4all.tech have not been updated by this work.

REVERTED at the user's request. Active homepage restored from experiment 02 snapshot. Rejected component and frame assets archived under artifacts/rejected-dabba. No remote deployment performed.
