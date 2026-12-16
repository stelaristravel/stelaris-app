# Phase 2 — shape briefs

Compact briefs per group (impeccable `shape`). The spec (PROTOTYPE_SPEC §7) settles content and buttons,
so each brief records only the direction, the states and the decisions a builder must not invent.
Assumptions are marked **[A]** and listed in the Phase 2 report for confirmation.

## A · Access (A1–A4) — S1, S10

- **Job:** a U.S. frequent traveler arrives from the landing page or a shared link. They want in fast; a returning
  user types two fields, a new user is three short screens from an empty home.
- **Direction:** split bento on desktop (postcard photo tile + full lockup + tagline left, form tile right); on mobile
  the photo is a short band on top, then the lockup and the form. Calm, one primary per screen.
- **States:** sign-in default · wrong password (inline under the password field, focus returns to it) · loading button
  · offline (network action fails with the shared message) · social 800ms loading per provider. Sign-up: field errors on
  blur and on submit, focus the first invalid field, duplicate email. Forgot: default → sent (names the address).
  Onboarding: 3 steps with the stepper, every step skippable, values saved as you go.
- **Decisions:** password strength hint is a three-step meter with text (never color only). Social buttons are
  monochrome (provider names, no colored logos — BRAND §8 "no multicolor icons") **[A]**. Terms/Privacy open
  `/legal/*` placeholders in the same tab, the form keeps its values on return **[A]**.

## B · Home (H1), H · Trips (T1, T2, TL), J · Notifications (N1), K · Profile (PR) — S2, S9

- **Job:** the returning traveler checks what's next and gets to the trip, papers or alerts in one tap.
- **Direction:** a real bento with mixed tile sizes (2×2 next trip, 1×1 plan + wallet, 2×1 alerts, 2×1 recommended
  carousel). Hierarchy from size, not color. Clay only for the unread dot / one highlight per view.
- **States:** loading (skeleton bento in the same geometry), empty (S9: “No trips yet. Where to first?”), error with
  retry per tile, traveling (Phase 5), premium agent tile (Phase 4).
- **Decisions:** greeting by local time (morning < 12, afternoon < 18, evening). Countdown stamp “IN 12 DAYS” /
  “TOMORROW” / “TODAY”. T2 tabs are URL-driven (`?tab=`) so notifications can deep-link to Bookings. Trip overflow
  menu is a sheet on mobile and a popover-style menu on desktop **[A: both rendered as the shared Sheet for
  focus-trap consistency]**. Edit dates / travelers reuse the wizard controls in a sheet.

## C · Wizard (W1–W4) — S1, S7

- **Job:** turn “I want to go somewhere” into a draft trip in under a minute.
- **Direction:** focus chrome (no bottom nav), header back · “Plan a trip” · (Save draft), the 4-step stepper with
  the dashed route line, a sticky bottom action bar on mobile. The draft lives in the store, so back/forward and a
  refresh keep the choices.
- **States:** W1 search loading / no results / advisory tile (level ≥ 2, informational, never blocks). W2 invalid
  range (end before start, > 30 nights) shown inline. W3 min 1 adult. W4 interests prefilled from onboarding.
- **Decisions:** the calendar is a custom accessible grid (arrow keys move by day, Enter picks) — 1 month mobile,
  2 months desktop. Dates before today are disabled. “Save draft” creates the `draft` trip and goes to Trips **[A]**.

## D · Swipe & itinerary (SW, G1, I1) — S1, S2, S9

- **Job:** pick what you'd actually enjoy, quickly, then see it organized by day.
- **Direction:** one card at a time, the next card peeking underneath; the card follows the pointer, flies out
  past the threshold with ±8° rotation, springs back below it (Emil gestures skill: velocity-aware, pointer-captured,
  interruptible). Keep = clay heart (the one clay use on the screen). Running screen draws the dashed route between
  pins on the stylized map. Itinerary is a calm list with the route line down the left; map view is the stylized SVG.
- **States:** swipe loading / error / end of deck / “Keep at least 3 to run”. Running loading / forced failure.
  Itinerary loading / error / empty day / “no activities left” in Add activity (S9).
- **Decisions:** activity photos rotate the verified destination placeholders (no per-activity photography yet)
  **[A]**. Item “Change time” offers 30-minute steps from 07:00 to 22:30. Removing shows a toast with Undo.

## E · Hotels, transport, review (HT, TR, RV — Free) — S1

- **Job:** a self-service traveler books on partner sites with everything pre-filled, then saves the trip.
- **Direction:** partner tiles with clear “You'll book on their site.” notes and external-link icons; the areas to
  stay as three quiet tiles; review as a summary bento with the two-path choice (Save trip / Let Rovai handle it).
- **Decisions:** links come only from `lib/linkBuilders.ts` (§8). The pick-up tile's (Change) opens a sheet with date,
  time and place **[A]**. Member views of HT/TR/RV are Phase 4.
