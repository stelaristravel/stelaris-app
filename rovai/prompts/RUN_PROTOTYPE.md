# RUN — Rovai app prototype (Next.js, front end only)

> Open Claude Code in the `rovai/` root folder and paste everything below the line.
> Don’t paste the .md files: the prompt tells Claude which ones to read and in what order.

---

You are building the clickable prototype of the Rovai traveler app in `prototype/`.
FRONT END ONLY: no backend, real auth, payments, AI or maps. Everything runs on typed mock data and
mocked services. Work from the project root `rovai/`.

READ IN THIS ORDER before writing any code, then give me a 10-line summary of what you understood:
1. `brand/BRAND.md`: the brand. Key sections:
   §3 concept "Field Notes" · §4 color (incl. status + advisory) · §5 typography · §6 logo ·
   §7 bento layout & breakpoints · §8 components · §9 imagery & stylized map · §10 voice & labels ·
   §11 motion (incl. swipe card) · §12 accessibility
2. `brand/tokens.css`: the ONLY source of colors, fonts, radii, shadows and motion (Tailwind v4 @theme).
3. `prototype/PROTOTYPE_SPEC.md`: what to build. Key sections:
   §1 purpose · §2 stack & architecture (Next.js) · §3 app shell & navigation · §4 data model & seeds ·
   §5 scenarios S1–S11 + Demo panel · §6 master flow · §7 screens & buttons: A access · B home ·
   C wizard · D swipe & itinerary · E hotels & transport · F plans · G member & premium · H trips ·
   I wallet · J notifications · K profile · L overlays/system ·
   §8 link builders · §9 itinerary generator · §10 checklist · §11 open questions
4. `brand/references/old-mockups-light.png` and `old-mockups-dark.png`: Paz's 11 original screens.
   Keep their CONTENT and STRUCTURE; replace their style with BRAND.md §3. Where they differ from
   the spec, the spec wins.
Re-read the referenced section before each phase, and cite it (e.g. "per PROTOTYPE_SPEC §7-D")
when you report.

PRECEDENCE: PROTOTYPE_SPEC.md > BRAND.md > tokens.css > any skill or library default.
If two documents conflict, stop and ask me.
`prototype/` must never import from `landing/`; copying and adapting components is allowed.

STACK (PROTOTYPE_SPEC §2)
Next.js (App Router, `src/` dir) · React · TypeScript · Tailwind CSS v4 · Node 22+.
lucide-react · `motion` (swipe and sheets only) · `sonner` (toasts) · one store
(context + reducer, or Zustand) persisted to localStorage and hydrated after mount.
No API routes, no Server Actions, no database.

PHASE 0 — Skills
Check that Impeccable, UI UX Pro Max, Taste Skill and Emil Kowalski's skills are available at the
root. Install any that are missing:
- Impeccable: `curl -fsSL https://impeccable.style/prompts/agent-setup.md` (follow the steps)
- UI UX Pro Max: `npx uipro-cli init --ai claude`
- Taste Skill: `npx skills add Leonxlnx/taste-skill`
- Emil Kowalski skills: `npx skills@latest add emilkowalski/skills`
Run `/impeccable init` for this project with BRAND.md §2–§3 and PROTOTYPE_SPEC §1 as context.
Skills are for craft, UX rigor and review only; they must not change BRAND.md §3–§9.

PHASE 1 — Foundation (§2, §3, §4, §5)
- `npx create-next-app@latest prototype --ts --tailwind --app --src-dir --eslint --use-npm`
  (no Turbopack-specific config needed).
- `scripts/sync-brand.mjs`: copies `../brand/tokens.css` → `src/styles/brand-tokens.css` and
  `../brand/logo/*` → `public/brand/`. Wire it to `predev` and `prebuild`.
  `src/styles/globals.css`: `@import "tailwindcss";` + `@import "./brand-tokens.css";`.
- Fonts via `next/font/google` mapped to `--font-display`, `--font-sans` and `--font-mono`
  (BRAND.md §5). `next/image` with Unsplash in `remotePatterns`.
- Folder structure as §2. Thin `page.tsx` files render components from `src/screens/`.
  Routes follow §7; `:id` becomes `[id]`.
- Types from §4 and seed data. Mocked services in `src/services/` (400–1200ms, forced-failure
  switch); components get data only through services.
- App shell per §3: bottom nav (Home, Trips, center "+", Wallet, Profile), header bell, and a
  desktop sidebar from 1024px. Components per BRAND.md §8, with all states.
- Demo panel per §5 (S1–S11, Reset, toggles, "Advance member status") and `/dev/screens`.
→ Report: the shell at 390px and 1440px, the Demo panel open, and the `/dev/screens` skeleton.

PHASE 2 — Core flow: S1, S2, S9, S10 (§6, §7 A–E, H, J, K, §8, §9)
- Screens: A1–A4, H1, W1–W4, SW, G1, I1 (list + stylized SVG map), HT/TR (Free variant), RV,
  T1, T2, TL, N1, PR.
- `src/lib/linkBuilders.ts` exactly as §8; `runItinerary` deterministic, exactly as §9.
- Swipe with Emil's `gestures` skill + BRAND.md §11 (threshold, ±8° fly-out, spring-back,
  buttons, keyboard ← →, Undo).
- Before each screen group, run `/impeccable shape` with its §7 section, and use UI UX Pro Max
  for forms, navigation and empty states.
- Every button behaves as listed in §7. Empty, loading and error states per §10.
→ Report: walk through S1 end to end, with screenshots at 390px and 1440px.

PHASE 3 — Travel Wallet: S8 (§7-I)
WL1–WL4: scan (`capture="environment"`), upload, manual entry; mocked reading → review with
editable fields; unrecognized, duplicate and upload-failed cases; the passport-expiry warning
against the trip dates; the full-screen boarding pass.
→ Report: S8 walkthrough.

PHASE 4 — Member & Premium: S3, S4, S5, S11 (§7-E Member variant, §7-F, §7-G)
P1 with the paid-plans toggle ("Opening soon" + Notify me), P2 "Demo checkout — no charge",
M1 status timeline with the customer-facing labels, M2 approve / request changes with a note
+ counter + Send response, M3 messages with a mock reply, M4 agent with the weekday/weekend state.
"Advance member status" → confirmed → docs auto-filed in the Wallet ("Added by Rovai") +
a booking_confirmed notification. Use Paz's London case (flight + hotel + car + bikes) as S4.
→ Report: S3 and S4 walkthroughs.

PHASE 5 — On the trip & alerts: S6, S7 (§7-B Today mode, §7-C W1, §7-L AD1, §7-J)
Home Today mode (next item, weather, check-in ≤24h banner, one-tap boarding pass); advisory tile
in W1, trip tag, AD1 sheet with the official link + "Informational" note, and a level-change
notification. Advisory colors per BRAND.md §4.
→ Report: S6 and S7 walkthroughs.

PHASE 6 — Polish & review (§10 · BRAND.md §11, §12)
- emil-design-eng / animate, then `review-animations`; `mobile-native`; `break-ui` with
  worst-case data (long names, 30-night trip, 0 and 40 activities, 50 documents).
- Run `/impeccable critique`, `/impeccable audit`, `/impeccable harden` and `/impeccable polish`,
  and Taste Skill's browser check at 390, 768, 1024 and 1440.
- Fix every issue, or explain why you skipped it.
- `npm run build` passes with no console errors or hydration warnings.
- Save screenshots of each scenario at 390px and 1440px to `prototype/review/`.
- Write `prototype/README.md`: run it, use the Demo panel, where the mocks live, and how
  `src/services/` gets swapped for the real backend.

FINAL REPORT
Paste the §10 checklist ticked item by item, then the §11 open questions for Paz, then everything
still placeholder. Stop at the end of each phase and wait for my OK before continuing.
