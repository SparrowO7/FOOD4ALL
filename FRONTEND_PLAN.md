# Food4All.tech — frontend upgrade brief (for the coding agent)

You are working in the source repo of https://food4all.tech/, a nonprofit food-rescue platform for India (final-year project). Donors (lawns, event venues) list surplus vegetarian food, verified NGOs claim it, each batch gets a QR record, and the handover is logged.

Goal: make the frontend feel premium and memorable ("wow") for a project viva, without changing backend logic, database schema, auth rules or routes.

## Rules
- First read the repo: identify the framework, styling system, fonts and colour tokens. Reuse them. Do not add a second styling system.
- Frontend only. Do not touch database queries, row-level security, auth flows or API contracts. Numbers shown must still come from the existing real data; never hard-code or inflate stats.
- Keep all existing copy unless a task below says to change it. Keep the editorial numbered section style ("02 / WHY WE EXIST").
- Vegetarian-only messaging and the "illustrative image" disclaimer must stay.
- Every animation must respect `prefers-reduced-motion`. 3D must be lazy-loaded and must not block first paint.
- Work one task per commit. After each task, run the build and lint, and check the page at 375px and 1440px wide.
- Allowed new dependencies: `three` (or `@react-three/fiber` + `@react-three/drei` if the site is React), `gsap` (with ScrollTrigger), `lenis`, and one chart library only if none exists (`recharts` for React, otherwise plain SVG).

## Phase 1 — highest impact

### Task 1: 3D hero on the home page
A working reference exists at `C:\Users\Harsh Tiwari\food4all-landing\` (`index.html`, `main.js`): a Three.js globe with a wireframe overlay and glow, three kinds of nodes (donor amber, NGO green, people rose) with pulse rings, curved arcs with dots travelling donor → NGO → people, floating low-poly food, a starfield, mouse parallax and scroll-driven zoom.
- Port that scene into the home hero as a background canvas behind the existing headline and buttons.
- Rotate the globe so India faces the camera on load.
- Recolour nodes, arcs and glow to the site's own colour tokens.
- Phones and low-power devices: cap pixel ratio at 1.5, halve node and star counts. Reduced motion: render one static frame.
- Done when: hero text stays readable over the canvas, no layout shift, no console errors, canvas pauses when off-screen.

### Task 2: /impact as a "live ledger"
Currently shows developer notes to visitors and plain number tiles.
- Delete this visible copy: "Derived from real rows. We track `expired/missed` too — it signals integrity to evaluators. Admin sees global totals; others see their scoped slice via RLS."
- Replace with: "Every number here is a recorded handover. We show the ones we missed too."
- Keep the five metrics (meals served, donations completed, active volunteers, partner NGOs, expired / missed), same data source. Count each up from 0 when scrolled into view.
- Add a lifecycle bar: completed vs expired / missed, labelled with real counts.
- Give "Expired / missed" its own panel titled "What we lost, and why we show it." with one line: "Hiding missed pickups would make us look better and help no one."
- If per-donation data is already available to this page, add a batch timeline: one row per donation with its stages (listed, claimed, picked up, served or expired). If not available without backend changes, skip and note it.
- Add a donations-over-time chart only if dated rows are already available. Small numbers are fine; do not pad them.
- Done when: no developer-facing wording remains, numbers match what the home page shows, page works signed out and signed in exactly as before.

### Task 3: make home and impact numbers agree
Home shows servings, NGOs and volunteers; impact shows more. Both must read from the same source and use the same labels. Home stats get the same count-up animation.

## Phase 2 — story and dead ends

### Task 4: scroll story for the three steps
The home "how it works" steps (source → connection → handover) become one pinned section using GSAP ScrollTrigger.
- As the user scrolls, a food box moves through the three steps while each step's existing text swaps in.
- Final beat: a QR code is scanned and a receipt card appears, using existing copy ("A scan closes the loop.").
- Below 768px or with reduced motion: fall back to the current stacked cards with a simple fade-in.

### Task 5: signed-out /donations
Currently only a sign-in prompt.
- Above the prompt, show three clearly labelled sample cards ("Sample listing"), blurred, with food type, servings and a pickup-window countdown.
- Keep the existing prompt text and "Sign in to find food" button on top of the blur.
- Do not expose any real listing data to signed-out visitors.
- Restyle the filter chips (All, Available, Claimed, Pickup scheduled, Veg) with clear active and hover states.

### Task 6: /auth/signup
"Connect as an NGO" on the home page lands here and hits "You are not verified by the COMPANY".
- Replace that line with: "Food4All is invite-only while we onboard our first partners."
- Add three role cards (Food donor, NGO, Volunteer), each with an icon, one line on what the role does, and a "Request an invite" button.
- The button opens a `mailto:` to the project's existing contact address (find it in the repo; if none exists, leave a clearly marked TODO and do not invent one).
- Keep the "Admin sign in" link.

## Phase 3 — polish

### Task 7: motion system
- Smooth scrolling with Lenis, wired to ScrollTrigger.
- Headings reveal line by line on scroll.
- Primary buttons: slight magnetic pull towards the cursor (desktop only).
- The "GOOD FOOD / GOOD PEOPLE / REAL IMPACT" marquee speeds up and reverses with scroll direction.
- Soft fade page transitions if the router supports them without hacks.

### Task 8: imagery
- Give all photos one treatment: duotone in the brand colours, consistent corner radius, subtle grain.
- Add width, height and lazy loading to every image; use the framework's image component if there is one.

### Task 9: quality pass
- Lighthouse on home and /impact, mobile: performance 90+, accessibility 95+. Fix what blocks it.
- Visible keyboard focus everywhere, colour contrast AA, alt text on images, `aria-hidden` on the decorative canvas.
- Report: what changed per task, anything skipped and why, before/after Lighthouse scores.
