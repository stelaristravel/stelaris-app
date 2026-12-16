# Phase 4 — shape briefs

Same format as Phases 2–3. PROTOTYPE_SPEC §7-E (member views), §7-F and §7-G settle content and buttons; this records
direction, states and the decisions a builder must not invent. Assumptions are marked **[A]**.

## F · Plans & membership (P1, P2) — S3, S11

- **Job:** a Free traveler who chose “Let Rovai handle it” understands in one look what a real team does for
  $59.99/mo, picks a plan, and gets their trip to an advisor without friction. In launch mode they learn it's coming
  and leave an interest signal, then keep planning for free.
- **Direction:** three plan cards side by side on desktop (stacked on mobile), Member raised and olive-bordered as the
  recommended one. Price in Fraunces, the feature list short, one button per card. Checkout is a single quiet column:
  a demo banner, plan summary, a card form that looks like Stripe Elements (one bordered group), cancellation text.
- **States:** P1 paid-on / opening-soon (S11). P2 default / processing 1.2 s / declined / success sheet.
- **Decisions:**
  - The plan the user is on shows a “Current plan” stamp instead of a button.
  - `?trip=` travels P1 → P2 so the success sheet can send that trip to an advisor and land on M1. Without a trip,
    success goes to Home **[A]**.
  - The card form comes prefilled with Stripe's public test card (4242…) so nobody types a real card into a demo
    **[A]**. Nothing is stored.
  - A forced failure (Demo panel) shows “Your card was declined.” under the form; offline shows the offline message.
  - [Keep planning for free] returns to the trip's review when there is a trip, else Home.

## G · Member & Premium (M1–M4) + member HT / TR / RV — S3, S4, S5

- **Job:** the member sees where their trip is with a real person, approves or pushes back on each option in a
  couple of taps, and always knows who is on it and when they'll answer.
- **Direction:** M1 is a vertical timeline on the dashed route line (the logo's path), with the advisor card
  (initials avatar, “Your Rovai advisor”, last update). M2 is grouped option cards (Flight · Hotel · Car · Bikes) with a
  sticky decision counter. Messages are a calm thread, not a chat app: bubbles in surface/olive-50, timestamps in
  ink-3, attachments as wallet chips. M4 adds the agent card and an availability chip.
- **States:** M1 default / ready for review / confirmed (link to Wallet). M2 default / all decided / sending.
  M3 default / empty / sending / mock reply after 2 s. M4 weekday (“Available now”) / weekend (“Back Monday 9 AM ET”).
- **Decisions:**
  - **One decision per group** **[A]**: approving an option in a group with several (two hotels) chooses it; the
    others go back to “not chosen”. Request changes needs a note (spec; open question 6 for Paz).
  - Decisions made on HT / TR (member view) and on M2 are the same data; M2's [Send response] commits them:
    status → `changes_requested` if any group asks for changes, else `booking`. It also posts a summary message in
    the thread so the advisor “sees” it **[A]**.
  - S3: sending the trip to Rovai sets `request_received` with Laura as advisor; her first message and a
    notification arrive ~4 s later **[A]**.
  - Demo “Advance member status”: `planning → ready_for_review` attaches a proposal (London: Paz's case; other cities:
    a flight + hotel pair) **[A]**; `booking → confirmed` files the confirmations in Wallet (“Added by Rovai”), fires
    `booking_confirmed`, and sets the trip's hotel and transport from the approved options so Bookings fills in **[A]**.
  - M1 shows “Changes requested” only if it happened; it's a detour, not a fixed step.
  - Trip hub Status tab embeds the M1 timeline instead of a link.
  - H1 Premium: “Your agent” 2×1 tile with initials avatar, hours and the availability chip, [Message Ana] → M4.
  - Member HT: filter chips All / Luxury / Mid-range / Budget; (View on map) shows the hotels as pins on the
    stylized map **[A: positions are illustrative]**. Member TR: flight cards under Getting there; car / transfer /
    bikes cards under the chips, public transport keeps the tips.
  - Members without a proposal yet see “Laura will load options here” with the current status, never an empty list.

## Verification (end of Phase 4)

- **S3:** RV "Let Rovai handle it" → P1 → Choose Member → P2. A forced failure shows "Your card was declined."; the retry succeeds → "Welcome to Rovai Member" → Send my trip to Laura → M1 `request_received`. Laura's hello arrives about 4 s later.
- **S4:** M2: approve flight + hotel, request changes on the car (required note), approve bikes → Send response → M1 `changes_requested`. Demo › Advance → booking → confirmed. Wallet › Bookings now holds 5 docs "Added by Rovai" + insurance. M3 shows them as wallet chips.
- **S4 (all approved):** HT/TR member views → M2 → `booking` → confirmed.
- **S5:** H1 agent tile → M4 weekday (reply "Thanks, Gonzalo. I'm on it…") and `?state=weekend` (auto-reply, chip "Back Monday 9 AM ET"). Request a call → toast.
- **S11:** P1 shows "Opening soon"; Notify me → toast → "You're on the list".
- **Checks:** tsc, eslint and `npm run build` are clean. `BUILT_UP_TO = 4`.
- **Fixes found while reviewing:**
  - M1 on mobile: when there's a proposal to review, its tile now comes before the timeline.
  - P1 on mobile: the Member card comes first for Free users.
  - HT/TR: the filter chip row showed a scrollbar.
  - H1: the availability chip appeared twice and the message preview clamp leaked a third line.
  - P2: closing the welcome sheet no longer sends the trip; it goes back to the review screen.
