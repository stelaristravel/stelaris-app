# Phase 3 — shape brief

Same format as Phase 2: PROTOTYPE_SPEC §7-I settles content and buttons, so this records direction, states and the
decisions a builder must not invent. Assumptions are marked **[A]**.

## I · Travel Wallet (WL1–WL4) — S8

- **Job:** the traveler's papers in one calm place: find a number at the counter in seconds, know before a trip if
  something will stop them at the border, and add a new document without typing it all.
- **Direction:** a list, not a grid of cards. Each row: type icon in a tinted circle, title, holder, masked number in
  mono, expiry, a trip chip when linked, a warning stamp when expiring. Add flow is three equal tiles (scan, upload,
  manual), then a short “Reading your document…” moment and a review screen that looks like the document itself on the
  left (thumbnail) and editable fields on the right. Detail is a large preview with copy buttons beside numbers.
  Boarding pass opens full screen with a high-contrast “Show at the gate” toggle.
- **States:** WL1 loading / empty (“Keep your passport, visas and bookings here.” [Scan a document]) / no search
  results / S8 passport banner. WL2 default / reading 1.5s / upload failed [Try again] / file too large. WL3 detected /
  unrecognized (choose type chips) / duplicate ([Replace] · [Keep both]). WL4 default / added by Rovai / boarding pass.
- **Decisions:**
  - Tabs: **Documents** shows everything, **Bookings** = bookings + boarding passes, **IDs** = passports, visas and
    ID cards, **Loyalty** = loyalty cards **[A]**.
  - “Expiring soon” = expires within 6 months of today **[A]**. The S8 banner compares the passport with the end of
    each upcoming trip + 6 months, using Oct 2027 (confirmed in Phase 0, the spec's Feb 2027 is before the trip).
  - Reading is mocked from the file name: `passport`, `visa`, `boarding`/`bp`, `booking`/`hotel`/`confirmation`,
    `insurance`, `vaccine` pick the type; anything else is **unrecognized**. A detected passport when one is already
    saved shows the **duplicate** notice. Files over 10 MB are refused before upload **[A]**.
  - Upload failure uses the Demo panel's “Force next request to fail” (one-shot), so [Try again] then succeeds.
  - WL2 shows a small “Try a sample” row (Passport · Boarding pass · Unknown file) so presenters can run S8 without
    real files. It is labeled as a demo aid **[A]**.
  - The picked file stays in memory only (never in localStorage); after a refresh WL3 sends you back to WL2 **[A]**.
  - Share is a mock sheet that never sends anything; numbers are shown masked until the traveler taps Show.
  - The trip suggestion in WL3 is the next upcoming trip; the traveler can change or clear it.
