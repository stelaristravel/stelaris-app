# Phase 6 · Polish & review (PROTOTYPE_SPEC §10 · BRAND §4, §11, §12)

## Worst-case data (break-ui)

- **New Demo scenario: "Stress data (review only)"**, in `mocks/stress.ts`. It is review tooling, not a spec scenario [A]. It contains:
  - a very long name and email;
  - four companions with long names;
  - a **30-night trip with 40 liked activities** (the 12 real Santorini ones plus variants, one with a very long title);
  - a trip with **0 activities**;
  - 8 trips in total;
  - **50 documents**;
  - 24 notifications.
- **Automated overflow scan:** every main route checked at **390, 768, 1024 and 1440** with the stress data loaded, 17 routes × 4 widths.
  - The first pass found four real overflows at 390:
    - the trip hub, 806 px wide;
    - transport, 522 px;
    - the boarding pass with a long passenger name, 568 px;
    - profile, 758 px.
  - **Root cause:** 58 grids had no base column template. On mobile their implicit column grew to fit the content, so `truncate` and horizontal scrollers stopped working.
  - **Fix:** `grid-cols-1` (`minmax(0,1fr)`) on all of them. The boarding pass grid now uses `minmax(0,…)` with truncation.
  - Second pass: 0 overflows in 68 checks.

## Brand and accessibility

- **Clay once per view (BRAND §4):**
  - On Notifications, the rows' unread dots are the only clay: the bell dot is hidden on mobile and the sidebar dot on desktop.
  - On Swipe, the clay Keep button is the only clay: the sidebar dot is hidden.
- **Focus visible:** Checkout's card fields and the message composer removed the outline without a replacement. They now get the brand focus ring.
- **Checked and already in place:**
  - native `<dialog>` with focus trapped inside (verified with Tab) and Esc closing (verified);
  - global `prefers-reduced-motion` in the tokens, plus `useReducedMotion` in every `motion` component;
  - no emoji in the code;
  - keyboard Tab order with a visible ring.

## Console

- **Dev server:** no hydration warnings and no errors while walking the scenarios.
- **Known dev-only message:** `Could not validate instant` on `/profile/<invalid>` (for example `/profile/edit`). The page correctly shows the 404 ("This page took a wrong turn"). It only happens on invalid section URLs, never from the UI's own links.
- **`npm run build`:** clean, 38 routes.

## Other changes

- **S6 follow-ups from the Phase 5 review:**
  - The H1 greeting uses the pinned time in review states.
  - The TL day chips scroll to the current day on mobile.
- The Demo panel time row fits; its button now reads "Reset".
- The `README.md` is written (run it, Demo panel, mocks, swapping `src/services/` for the backend).

## Screenshots

- `review/scenarios/S01…S11-1440.jpg` and `S01…S11-390.png`: each scenario's first screen as loaded from the Demo panel. The "Loaded S…" toast names the scenario.
- Phase walkthroughs are in `review/phase-1…5/`.

## Formal skill passes (impeccable critique · audit · harden · polish, review-animations)

Four read-only reviewers ran in parallel (design critique, browser evidence + detector, technical audit, animation review); fixes were applied afterwards in one pass. Critique snapshot: `rovai/.impeccable/critique/2026-12-10T02-14-24Z__prototype-src.md`.

- **Scores before fixes:** critique 26/40 (Nielsen), audit 15/20, animation review "Block".
- **Detector (impeccable 0.1.36):** source scan 0 findings before and after. URL scan: `cream-palette` and `overused-font` are false positives under the brand (paper background, Fraunces/Instrument Sans).

### Fixed

- **Motion:** press feedback now animates (`scale` added to the transition lists, which Tailwind v4 needs) and is .98 everywhere; swipe presses never wait on the fly-out (a new press lands the flying card at once, no presses dropped); the fly-out always clears the screen; flick threshold eased (400 px/s once the card moved 32px); progress bar animates `scale` instead of `width`; skeleton shimmer linear and no longer doubled; infinite animations stop under reduced motion and the button spinner goes static; hover image zooms removed; G1 copy 8px rise, 220ms in / 150ms out; map pins from .9 and no bounce; sheets close in 220ms, follow the finger 1:1 downward and keep the drag under reduced motion; typing dots on a 1.2s wave; hover only on real pointers.
- **Swipe Undo bug:** Undo now walks back only this visit's decisions, newest first, and the undone card returns on top (before, it could silently revert an old decision on a card that wasn't on screen). Undo stays at end of deck; `Z`/`Backspace` undoes; Start over shows "Cleared N choices" with Undo. Header names the trip ("Santorini · May 20 – 27, 2027").
- **Page titles:** every route has its own `<title>` ("Proposal · Rovai", …), so route changes are announced.
- **Touch targets:** `hit-44` utility (invisible 44 × 44 hit area, no layout change) on `Button size="sm"`, timeline day chips, the switch, "See all" links and the advisory stamp; tabs at least 44px wide.
- **200% text:** stamps wrap instead of running off screen; M2 option buttons and the swipe controls wrap; tile headers wrap; bottom-nav labels truncate. Proposal and swipe no longer overflow at 200%.
- **ARIA:** tabs and panels linked (`aria-controls` / `aria-labelledby`); M2 buttons name their option ("Approve: The Strand Townhouse"); consent error linked to its checkbox; `Textarea` only references a message that exists; switch description linked; NowMarker is a list item with screen-reader text; Trips list cards are h2; T2 hero city is no longer a second heading; sidebar `aside` labelled; scroll padding keeps focus above the bottom nav; trip-hub skeleton says "Loading your trip".
- **Polish:** arbitrary radii and `text-[2rem]` swapped for tokens; deprecated `next/image priority` replaced with `loading="eager"` + `fetchPriority`; the Demo button is a slim tab on the left edge on mobile (no longer covers "Plan a trip").

### Verified

- `tsc`, `eslint`, `npm run build`: clean, no warnings. Detector: 0.
- Browser: Start over → Undo restored all 12 choices; five rapid → presses all landed; `Z` twice brought back the last two cards in order; Santorini data put back exactly as before (10 kept, 2 skipped). 44px hit area confirmed with `elementFromPoint`. Tabs/panels wiring and titles confirmed. No console errors on the walked pages.

### Not done (and why)

- **Calendar days stay 40px:** cells are adjacent in a 7-column grid; a larger invisible hit area would overlap neighbours.
- **Mobile inner-header title (17px) smaller than content h2s:** deliberate nav-bar pattern (iOS-style bar title).
- **200% text residue:** timeline time gutter (`AA123`) and the wallet header "Add document" button still push past the edge at 200%; bottom-nav labels truncate.
- **Select style repeated in 7 places, `text-[1.75rem]` off-scale, boot skeleton mounting screens twice:** refactors with regression risk and no user-visible defect; left for the build phase.
- **Brand vs animation standards (sheet curve, keyboard swipe motion):** BRAND §11 kept.

## Design fixes from the critique (approved)

Five critique findings changed PROTOTYPE_SPEC behavior, so they waited for an OK. They are now in:

1. **M2 proposal:**
   - Each option says who the price covers ("Covers 2 adults · 1 child"), or shows a warning stamp when it doesn't cover everyone, plus its cancellation terms.
   - The footer shows "Approved so far: $X".
   - The button reads "Review and book N" and opens a sheet with the approved items, the total, what was sent back for changes and what happens next. The sheet says nothing is charged until Laura confirms payment with the traveler.
   - The London seed was fixed: the flight covers 2 adults + 1 child ($2,640), the hotels are family rooms, "VIP" became "LATE CHECKOUT", and hotel options no longer show landmark photos.
2. **Proposal visibility:**
   - Home's olive tile becomes "Needs you · Your London proposal is ready" (→ M2) while a proposal waits; otherwise it stays "Plan a trip".
   - Recommended skips every destination with an upcoming trip.
   - On T2, member trips still in planning put Status first and open on it, and a banner says "Review proposal".
   - Tab rows that scroll fade at the cut-off edge.
3. **Documents vs trip dates:** passport, visa, ID and insurance are checked against every upcoming trip (passport: 6 months past the return; the others: still valid on the day you're back). The problem names the document, the date and the trip ("Your USA Visa expires Jun 10, 2027, before you're back from London (Jun 17, 2027).") in four places: the wallet banner, "Check before you travel", the Home Wallet tile and T2 → Documents.
4. **Itinerary overwrite:**
   - "Run itinerary" from the swipe deck asks "Replace your itinerary?" when the trip already has days.
   - Edit dates warns that the itinerary will be rebuilt, and its toast has Undo (old dates and days restored).
5. **Photos:** an activity shows a photo only where a verified placeholder really shows it (Oia sunset, Westminster, Tram 28, the Zócalo…). The rest show a sand postcard mat with the category icon and "Photo coming soon". Real per-activity photos wait for Paz or licensing (BRAND §9).

**Verified (S4 loaded, then reset):**
- Home tile and wallet warning; T2 opening on Status with the banner and the visa problem under Documents; wallet banner text.
- M2 totals: $5,555 in the all-decided state; $4,715 for the cheaper hotel with everything approved, with "Book 4 items · $4,715".
- The swipe card mat; the Replace-itinerary confirm.
- No console errors and no overflow at 390px on those pages. `tsc`, `eslint`, `npm run build` clean.

**Open for Paz:** cancellation wording and payment timing in M2 are demo copy; whether hotels need their own photos before Tuesday.
