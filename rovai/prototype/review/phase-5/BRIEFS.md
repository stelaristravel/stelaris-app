# Phase 5 — S6 On the trip · S7 Travel advisory

Spec: §5 (S6, S7, Demo panel), §7-B (H1 Traveling state), §7-H (TL “Now” marker), §7-I (WL4 boarding pass),
§7-J (checkin and advisory notifications), §7-L (AD1). [A] marks my assumptions.

## S6 · On the trip

- **Confirmed by the user (2026-12-09):** S6 starts on **day 2** (May 21, 2027) of the Santorini trip.
  - Demo panel › **Departure day** jumps to May 27 at 8:30 AM. That opens check-in for the return flight AA124: “Check-in is open for AA124 to Miami”.
  - The same check runs for any flight within 24 h. On May 19 it reads “Check-in is open for AA123 to Santorini”, the spec copy.
- **Demo clock [A]:** the Demo panel gains a time override next to the date.
  - S6 sets May 21 · 11:40 AM, so the Today tile, the TL “Now” marker and the banners read the same in every review.
  - “Real date” clears both the date and the time.
- **H1 Today tile** replaces Next trip (2×2) while a trip is `traveling` on the demo date:
  - “Today · Day 2 of 8 · Santorini” and a weather chip (°F, deterministic per destination and date [A]).
  - The current item (“Now”) or the next one (“Next · in 40 min”), with its time, icon, place and travel time from the previous item.
  - The rest of the day as a short list, then [Open timeline] → TL.
  - When check-in is open, a banner: “Check-in is open for AA124 to Miami.” [Open boarding pass].
- **Boarding pass in one tap:**
  - [Open boarding pass] → `/wallet/:docId?gate=1`, which opens WL4 straight into the full-screen gate view.
  - On the departure-day jump, the AA124 pass is added to the Wallet [A: the airline issues it when check-in opens], along with a `checkin` notification.
- **Weather:**
  - Day 3 is rainy in the afternoon, matching the seeded notification “Rain expected tomorrow afternoon”.
  - TL shows the same weather next to the day heading while traveling [A].
- **Review states:** H1 `?state=traveling` (day 2, 11:40) and `?state=check-in` (departure morning, 8:30 AM). WL4 `?gate=1`.

## S7 · Travel advisory

- These already exist from Phase 2: the W1 inline tile (`LEVEL 3 · RECONSIDER TRAVEL`), the trip tags on T1, T2 and H1, and the AD1 sheet.
- **AD1 opens from any URL** with `?advisory=<destinationId>`. That is how a notification links to it [A].
- **Simulated level change [A]:** Demo panel › **Simulate advisory change** switches Colombia between Level 3 and Level 2.
  - The change shows everywhere: W1 tile, trip tags, AD1, which reads “Updated today”.
  - It posts an `advisory` notification, “Colombia advisory changed to Level 2.”; the next click posts the spec copy, “… Level 3.”
  - The notification links to AD1 on the Cartagena trip if one exists, otherwise on Notifications.
  - Levels are never blocking: copy stays informational, “Check official sources before you travel.”

## Verification (2026-12-09)

- **tsc, eslint, `npm run build`:** all clean (38 routes).
- **S6 (1440 and 390):**
  - Load S6. H1 “Today · Day 2 of 8”, Santorini, 75°F Sunny, **Now** Akrotiri excavations (9:30 AM), then Later today. The Now window is 3 h [A].
  - TL day 2: Now marker and weather. Mobile: the selected day chip scrolls into view.
  - Demo › Departure day: banner “Check-in is open for AA124 to Miami. Today at 3:30 PM · in 7 h”, the check-in notification on top of Alerts, and Wallet 7 → 8.
  - [Open boarding pass] opens `/wallet/doc-bp-aa124?gate=1`, the gate view (JTR → MIA, Gate A3, Seat 14C, high contrast).
- **S7:**
  - Load S7. W1 shows the Level 3 tile, then Cartagena is chosen and the wizard runs, creating a Cartagena draft with a LEVEL 3 tag.
  - Demo › Simulate advisory change shows the toast “Colombia advisory changed to Level 2.” and the notification.
  - The notification opens `/trips/cartagena-…?advisory=cartagena`: AD1 Level 2 with level-matched copy (“Exercise increased caution…”), “Updated Dec 9, 2026”.
  - Closing removes the param; the trip tag reads LEVEL 2 · INCREASED CAUTION.
- **Fixed during verification:**
  - The AD1 summary did not follow the level; it is now level-aware.
  - The Demo date row clipped “Real date”, now labeled “Reset”.
  - The H1 greeting in review states used the real hour.
  - The mobile TL day chip was off-screen.
- **Screenshots:** `s6-01…07`, `s7-01…04` in this folder.
