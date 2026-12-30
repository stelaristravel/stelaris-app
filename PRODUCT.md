# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Fixed by `docs/specs/PROTOTYPE_SPEC.md` §2: Next.js (App Router, `src/`), React, TypeScript, Tailwind CSS v4, Node 22+, lucide-react, `motion` (swipe and sheets only), `sonner` (toasts). Front end only: no API routes, Server Actions, database or real auth. Mobile-first at 390px; desktop sidebar from 1024px.

## Users
U.S.-based travelers who take several trips a year and want them organized: busy professionals, couples and families, and people who used to rely on a travel agent. Design decisions optimize for this traveler first (confirmed by the owner, Dec 8, 2026).

## Product Purpose
Stelaris keeps a whole trip in one place: AI-assisted planning (wizard, activity swipe, generated itinerary), hotels and transport, a document wallet and a day-by-day timeline. Members also get a real travel team that plans, quotes and books for them.

Success for the traveler: the trip is planned, booked and documented without loose ends, and on the trip they can find the next thing (an item, a boarding pass, a passport) in one tap.

## Positioning
A real travel team stands behind the app, and the traveler approves everything before it is booked. Positioning line: "The calm, organized way to travel, planned by you or by us." Self-service (Free) and done-for-you (Member, Premium) are one continuous flow, not two products.

## Operating Context
- This repository builds the **clickable front-end prototype**. It is reviewed with María Paz (founder) every Tuesday: walk the full flow, change steps quickly, check every button and state, and switch scenarios S1–S11 from a Demo panel without code changes.
- Travelers use it on a phone while planning and while traveling (airports, streets, check-in desks), and on desktop while planning.
- Free users book on partner sites (Google Flights, Skyscanner, Expedia, Google Hotels) through pre-filled links.
- Members follow a request status: Request received → Planning your trip → Ready for your review → Changes requested → Booking → Confirmed → Traveling → Completed. The final wording is pending Paz.
- Premium adds a named agent. Members can write any time, any day; no hours or reply time are promised (Paz, Dec 2026).

## Capabilities and Constraints
- Plans: Free · Member $59.99/mo · Premium $199.99/mo. Paid plans switch on only after the LLC and Florida Seller of Travel registration. Until then: "Opening soon" with Notify me, and a "Demo checkout — no charge" banner.
- Out of scope for the prototype: real authentication, payments, AI, live maps, email, push notifications, and the internal worker portal.
- The itinerary generator is a deterministic mock (`runItinerary`); maps are a stylized flat SVG.
- Travel advisories are U.S. State Department levels 1–4. They are informational, never block a trip, and always link to travel.state.gov.
- Language: English (v1). No dark mode in v1.
- Precedence: `docs/specs/PROTOTYPE_SPEC.md` > `docs/brand/BRAND.md` > `src/styles/brand-tokens.css` > any skill or library default.
- Open: navigation simplification, status vocabulary, the required change-request note, bike providers, agent calls, and the London demo trip (SPEC §11).

## Brand Commitments
Binding and owned by `docs/brand/BRAND.md` §3–§12 and `src/styles/brand-tokens.css`. Skills may not alter them. They include choices a generic detector may flag, and they stay as written:
- "Field Notes" concept: matte navy (`olive-*` tokens) + cool mist whites (`paper`, `surface`), ink text, muted brass (`clay`) as the single accent (at most once per view).
- Bento grid of flat tiles with 1px hairlines; radii sm 10 · md 14 · lg 20 · xl 28 (modals and hero tiles).
- Fraunces headings (weight 450), Instrument Sans UI, JetBrains Mono for codes.
- Signature details: dashed route line, passport-stamp labels (mono uppercase, used as status and plan tags), postcard photo mats, and a very subtle paper grain on large empty areas only.
- Voice: calm, warm, precise and brief; sentence case; no exclamation marks, emoji or travel clichés.
- Motion per Emil Kowalski's principles: 150/220/320ms, `ease-soft`, transform and opacity only, reduced motion respected.
- Logo: a four-point star in a fine ring, drawn in code. It is a placeholder until the final vector arrives (BRAND §6).

## Evidence on Hand
- Paz's 11 original screens: `docs/brand/references/old-mockups-light.png`, `old-mockups-dark.png`. Structure and content only, not style.
- Logo: placeholder in `src/components/Brand.tsx`. No final files yet.
- Demo persona Gonzalo Monge; Santorini trip May 20–27, 2027; London member case (flight + hotel + car + bikes). These are demo data, not real customers.
- Absent, and not to be fabricated: testimonials, customer counts, real prices from partners, licensed photography (Unsplash placeholders only), the founder's photo and bio, real advisory feed data.

## Product Principles
1. The traveler approves everything; nothing is booked or changed silently.
2. One trip, one place: itinerary, bookings and documents always link back to the trip.
3. Calm over hype: specific, quiet information beats urgency and decoration.
4. Every scenario must be demonstrable from the Demo panel; nothing is a dead end.
5. Safety information informs and never blocks.

## Accessibility & Inclusion
WCAG 2.1 AA (contrast checked in BRAND §4), visible focus, touch targets ≥ 44px, labeled inputs, alt text, `aria-label` on standalone icons, the full flow keyboard-operable (including swipe with ← / →), and status never shown by color alone (BRAND §12).
