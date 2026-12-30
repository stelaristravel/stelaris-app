# Stelaris — Brand Parameters & Style Guide

> **Document 1 of 3.** The single reference for how Rovai looks, sounds and behaves.
> Values live in `src/styles/brand-tokens.css` — this file explains them.
> Owner: Santiago Arias (ADDSTRATEGIC) with María Paz. Version 2.0 — December 30, 2026.
> Status: **Stelaris is the only brand.** It replaces Rovai, the first working name. The logo is still a placeholder (see §6 and §13).

---

## 1. Where everything lives

```
docs/brand/BRAND.md             ← this guide: the rules
docs/brand/references/          ← original mockups from Paz: STRUCTURE ONLY, not style
src/styles/brand-tokens.css     ← the values: colors, type, radius, motion (Tailwind v4 @theme)
src/components/Brand.tsx        ← the logo, drawn in code (placeholder; vector pending)
src/app/icon.svg, favicon.ico   ← the browser tab icon
docs/specs/PROTOTYPE_SPEC.md    ← the prototype spec (Next.js app)
```

The landing page lives in its own repository.

**Rule:** colors, fonts, radii, shadows and motion come only from `brand-tokens.css`. No hex values in components. If a value is missing, add it to `brand-tokens.css` first.

---

## 2. Brand essentials

| | |
|---|---|
| **Name** | Stelaris (always written “Stelaris”). In code, use `BRAND_NAME` from `src/lib/brand.ts` |
| **Tagline** | Your journey, perfectly mapped. |
| **What it is** | A web app that keeps a whole trip in one place (AI-assisted planning, hotels and transport, a document wallet and a day-by-day timeline) with a real travel team behind it for members. |
| **Who it is for** | U.S.-based travelers who take several trips a year and want them organized: busy professionals, couples and families, and people who used to rely on a travel agent. |
| **Founder** | María Paz, a travel-industry professional who is now independent. |
| **Language** | English (v1). |
| **Plans** | Free · Member US$59.99/mo · Premium US$199.99/mo (paid plans switch on after the LLC and Florida Seller of Travel registration). |

**Positioning line:** *The calm, organized way to travel, planned by you or by us.*

---

## 3. Style concept — “Field Notes”

Most travel brands look alike: saturated blue skies, sunset hero photos, teal and coral gradients, big shadows, emoji. **Stelaris deliberately goes the other way.**

Stelaris should feel like a **well-kept travel journal or a leather passport folder**: quiet, tidy and trustworthy. It is minimal, homey (*casero*) and professional at the same time.

| Stelaris is | Stelaris is not |
|---|---|
| Calm, sober, warm | Loud, hype, “adventure awaits!” |
| Matte navy, mist paper and ink | Teal/mint, bright ocean blue, neon, gradients |
| Bento grid of tidy tiles | Floating glass cards, heavy shadows |
| Serif headings + clean sans | Generic geometric sans everywhere |
| Real, natural photos used sparingly | Wall-to-wall stock sunsets |
| Hairlines, stamps, dashed route lines | 3D icons, emoji, colorful icon sets |

### Signature details (use them, but lightly)
1. **Bento grid.** Content sits in tiles of different sizes on one grid. Tiles have a 1px hairline border, `rounded-lg` and a soft resting shadow (`shadow-card`) that lifts them off the paper.
2. **Dashed route line.** Use it to connect steps: how-it-works, the wizard stepper, the timeline, and the trip status.
3. **Passport stamp.** Small mono uppercase labels with an outlined border (`.stamp`). Use them for statuses, tags and “Early access”.
4. **Postcard photos.** Photos sit in a thin surface-colored mat (6px), `rounded-md`, sometimes with a stamp overlapping a corner.
5. **Monospace for codes.** Use mono for confirmation numbers, flight codes, passport numbers (masked) and booking references.
6. **Paper grain.** A subtle texture. In the app it is part of the page background on every screen. Never inside tiles, cards or sheets: they stay clean surfaces on top of the paper.

---

## 4. Color

Matte navy and cool mist whites carry 90% of every screen. Ink is for text. Muted brass is the single warm accent.

**Token names:** they come from the first palette and stay the same so components don’t change. `olive-*` is the navy scale, `clay` is brass and `sand` is champagne.

| Role | Token | Hex | Use |
|---|---|---|---|
| Page background | `paper` | `#F1F2F4` | Every page and app background |
| Card / tile | `surface` | `#FCFCFD` | Bento tiles, cards, sheets, inputs |
| Well | `sunken` | `#E7EAEE` | Segmented control track, inactive areas, skeletons |
| Hairline | `line` | `#DADEE4` | Borders and dividers (1px) |
| Hairline strong | `line-strong` | `#C3C9D2` | Hover borders, input borders |
| Text | `ink` | `#141A24` | Headings and body |
| Text secondary | `ink-2` | `#414957` | Supporting text, icons |
| Text meta | `ink-3` | `#5F6775` | Captions, timestamps, placeholders |
| **Brand** | `olive-600` | `#34486A` | Primary buttons, links, active nav, logo |
| Brand core | `olive-500` | `#4D6180` | Illustrations, charts, progress |
| Brand dark | `olive-700` | `#263857` | Pressed state, dark brand blocks (footer, CTA band) |
| Brand tints | `olive-50…200` | `#EEF1F5…#BFC9D6` | Selected rows, chips, highlights |
| Accent | `clay` | `#9C7A4C` | Like/heart, “new” dot, one highlight per view. Never small text |
| Stamp fill | `sand` | `#E6E0D4` | Stamp/tag fills, postcard mats on dark |

**Status:**
- **success:** `#3D6656` on `#E0EBE5`.
- **warning:** `#7D5D0E` on `#F5ECD6`.
- **danger:** `#A33F2C` on `#F6E3DE`.
- **info:** `#4A5D78` on `#E3E8EF`.

**Travel advisory levels:**

| Level | Meaning | Color |
|---|---|---|
| 1 | Exercise normal precautions | green `#3D6656` |
| 2 | Exercise increased caution | ochre |
| 3 | Reconsider travel | terracotta `#B4643C` |
| 4 | Do not travel | brick |

**Proportion guide per screen:** ~70% paper/surface · ~20% ink · ~8% navy · ≤2% brass.

**Contrast (checked, WCAG AA):**
- ink/paper 15.6:1
- ink-2/paper 8.1:1
- ink-3/paper 5.1:1
- white/olive-600 9.2:1
- olive-600/paper 8.2:1
- warning 5.2:1
- danger 5.1:1
- success 5.3:1
- info 5.5:1

**Dark mode:** not in v1. The tokens are named by role, so a dark theme can be added later by remapping them.

---

## 5. Typography

| Role | Font | Weights | Where |
|---|---|---|---|
| Display / headings | **Fraunces** (variable; `SOFT 50`, `WONK 0`) | 400–500, italic for one accent word | H1–H3, hero, big numbers, empty-state titles |
| UI / body | **Instrument Sans** | 400, 500, 600 | Everything else: body, buttons, labels, nav |
| Data | **JetBrains Mono** | 400, 500 | Codes, confirmation #, flight numbers, stamps |

All three are free on Google Fonts. In the Next.js projects, load them with `next/font/google` (self-hosted at build time) and map them to the `--font-display`, `--font-sans` and `--font-mono` tokens.

**Scale (px):** 12 · 14 · 16 (body) · 18 · 20 · 24 · 32 · 40 · 56 · 72 (landing hero only).

**Rules:**
- **Case:** sentence case everywhere: headings, buttons, labels. Uppercase only inside stamps and tiny eyebrow labels (mono, tracked +0.08em).
- **Tracking:** headings −0.02em; body normal.
- **Weight:** headings use weight 450 in Fraunces. Don’t bold serif headlines.
- **Width:** max ~68 characters per line for body text.
- **Numbers:** use tabular figures (`tabular-nums`) for prices, times and dates in lists.

---

## 6. Logo

The current mark is a **placeholder drawn in code**: a four-point star inside a fine ring, with “Stelaris” set in Fraunces. It is not the final logo.

| Piece | Component | Use |
|---|---|---|
| Mark | `BrandMark` | On its own, 24px or more |
| Mark + name | `BrandWordmark` | App header and sidebar (mark 28–32px) |
| Lockup | `BrandLockup` | Sign-in, onboarding and legal pages, 96px wide or more |
| Tab icon | `src/app/icon.svg`, `favicon.ico` | White star on navy |

- **Color:** navy (`olive-600`) on light backgrounds, white on navy, ink and photos with a dark overlay.
- **When the final vector arrives:** replace the drawing in `src/components/Brand.tsx` and the two icon files. Every screen follows.
- **Clear space:** keep at least a quarter of the mark’s width on every side.
- **Don’t:**
  - use gradients, shadows or outlines;
  - stretch or rotate the logo;
  - put it on busy photos without an overlay.

---

## 7. Layout — minimalist bento grid

- **Grid:**
  - desktop: 12 columns, max width 1200px, 16px gutters;
  - tablet: 6 columns;
  - mobile: 4 columns, 12px gutters, 16px side padding.
- **Spacing scale (4px base):** 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 56 · 80 · 120.
  - Inside tiles: 20–24px.
  - Between tiles: 12–16px.
  - Between landing sections: 80–120px.
- **Bento tiles:** `bg-surface border border-line rounded-lg shadow-card`. Pressable tiles and cards go to `shadow-card-hover` on hover. Tile sizes are 1×1, 2×1, 1×2 and 2×2 on the grid. A screen should mix sizes, not show a row of identical cards.
- **Hierarchy comes from size, position and whitespace, not from color or shadow.** Every card gets the same soft shadow; it separates cards from the paper, it doesn't rank them.
- **Radius:**
  - tiles and cards: `lg` (20px);
  - buttons, rows and photos: `md` (14px);
  - inputs: `sm` (10px);
  - chips and avatars: `full`;
  - modals and hero tiles: `xl` (28px).
- **Elevation:** two levels. `shadow-card` (≤8px blur) for tiles and cards resting on the paper: a soft relief with a polished top edge, light from the top-left and a short shadow down-right (`shadow-card-dark` on navy tiles); `shadow-overlay` for things that float: menus, sheets, dialogs, toasts and the swipe card. Never pair a border with a wide (16px+) shadow.
- **Breakpoints:** 360 · 390 (design base for mobile) · 768 · 1024 (sidebar appears) · 1280 · 1440.

---

## 8. Components (shared vocabulary)

| Component | Spec |
|---|---|
| **Button: primary** | `bg-olive-600 text-white`, height 44 (mobile) / 40 (desktop), `rounded-md`, 600 weight. Hover `olive-700`; press scale .98 |
| **Button: secondary** | `bg-surface border border-line-strong text-ink`; hover `bg-sunken` |
| **Button: ghost** | text `olive-600`, no border; hover `bg-olive-50` |
| **Button: destructive** | `text-danger`, outlined; filled only inside a confirm dialog |
| **Icon button** | 40×40 (44 on mobile), `rounded-full`, ghost style |
| **Input** | `bg-surface border border-line-strong rounded-sm` h-44, label above (14px, ink-2), helper/error below. Focus: border `olive-500` + ring `olive-200` |
| **Chip / filter** | `rounded-full border border-line px-3 h-8`; selected = `bg-olive-600 text-white` |
| **Stamp** | `.stamp`, used for status tags, plan badges and “Early access” |
| **Segmented control** | Track `bg-sunken rounded-full`; active segment `bg-surface` + hairline |
| **Tabs** | Text tabs with a 2px navy underline on the active tab |
| **Stepper** | Numbered circles joined by a dashed route line; done = navy fill + check |
| **List row** | 56–64px, leading icon in a 36px `bg-olive-50` circle, trailing chevron |
| **Bento tile** | See §7 |
| **Sheet / dialog** | `bg-surface rounded-xl shadow-overlay`; mobile sheets slide up from the bottom |
| **Toast** | Ink background, white text, bottom-center, 4s (Sonner is fine) |
| **Empty state** | Fraunces title + one line + one primary action + a small line illustration (navy, 1.5px stroke) |
| **Skeleton** | `bg-sunken` blocks with a soft shimmer (respects reduced motion) |

- **Icons:** Lucide, 1.5px stroke, 20px (16px in dense lists), `ink-2`. Status icons sit in tinted circles (e.g. `bg-olive-50 text-olive-600`).
- **The old mockups’ multicolor icons (red, blue, orange) are replaced** by this monochrome approach.

---

## 9. Imagery

- **Style:**
  - real travel photography with natural, warm light;
  - quiet places and textures (streets, tables, windows, landscapes);
  - people seen from behind or in detail, never posed stock smiles.
- **Grade:** slightly desaturated (~12%) and clean, with no warm tint, so photos sit comfortably next to navy (`.photo-grade`).
- **Framing:** postcard style inside tiles. Never full-bleed behind text unless there is an ink overlay at ≥60%.
- **Prototype:** Unsplash placeholders, credited in code comments. Launch photos need licensing or Paz’s own photos.
- **Maps:** a stylized flat SVG map (paper background, navy route, ink pins). No live map in the prototype.
- **Illustrations:** thin line drawings (1.5px navy), sparse. No 3D, no blobs.

---

## 10. Voice & copy

Stelaris speaks like **a well-traveled friend who keeps your papers in order**: calm, warm, precise and brief.

- **Short sentences.** Use “you” and “we”; the team is a real “we”.
- **Avoid:**
  - travel clichés (“wanderlust”, “adventure awaits”, “unforgettable”);
  - exclamation marks;
  - emoji in the UI.
- **Be specific:** “Check-in opens in 24 hours for AA123”, not “Don’t forget your flight!”.
- **Errors:** they say what happened and what to do next. Example: “We couldn’t read this document. Try a clearer photo or choose the type yourself.”
- **Dates:**
  - ranges: “May 20 – 27, 2027”;
  - times: “10:45 AM”.
- **Prices:** “US$59.99 / month” on the landing; “$59.99/mo” inside the app.

**Key labels:**
- Join the waitlist
- Plan a trip
- Run itinerary
- Save trip
- Let Stelaris handle it
- Approve
- Request changes
- Add document
- Scan document
- View on map

---

## 11. Motion

Motion follows **Emil Kowalski’s principles**: fast, purposeful, never decorative.

| Interaction | Spec |
|---|---|
| **Durations** | 150ms (hover/press) · 220ms (enter/exit, toggles) · 320ms (sheets, page transitions) |
| **Easing** | `ease-soft` = `cubic-bezier(0.23, 1, 0.32, 1)` for most things. No bounce, no parallax. Animate only `transform` and `opacity` |
| **Enter** | fade + 4–8px rise |
| **Press** | scale .98 |
| **Lists** | stagger 40ms, max 6 items (rise 8px + fade, 420ms) |
| **Swipe card** | follows the finger or mouse with drag. Past the threshold it flies out with a slight rotation (±8°); below it, it springs back. Buttons trigger the same motion. Keyboard: ← discard, → keep |
| **Sliding highlights** | tab underline, segmented pill and nav highlight glide to the new position (spring 340ms, no bounce) |
| **Page change** | the new screen fades in and rises 6px (320ms); query-only changes don't replay it |
| **Photos** | fade in with a slight settle once loaded (500ms), never pop |
| **Buttons** | solid buttons have a lit top edge and a short contact shadow (`shadow-button`); pressed, the shadow sinks in |
| **Reduced motion** | `prefers-reduced-motion` turns all of this into instant fades |

---

## 12. Accessibility baseline

- WCAG 2.1 AA contrast (checked above).
- Visible focus ring.
- Touch targets ≥ 44px.
- Every input has a label.
- Icons have `aria-label`s when they stand alone.
- Photos have `alt` text.
- The whole flow works by keyboard, including swipe (← / →).
- Never use color alone for status: always icon + text.

---

## 13. Decisions & materials needed from Paz

**To approve:**
1. The “Field Notes” direction in navy and mist: bento grid, serif headings.
2. The final Stelaris logo.
3. The fonts: Fraunces + Instrument Sans + JetBrains Mono.

**To send:**
4. The final logo in vector (SVG, AI or PDF).
5. Founder photo and a short bio / founding story (landing “Who we are”).
6. Photos she owns or prefers, or approval to use licensed stock.
7. Contact email, social handles and the legal name for the footer.
8. Whether planned prices are shown on the landing or listed as “coming soon”.
9. Her vocabulary for trip statuses and the steps of the member process.
10. Destinations and activities she wants featured, and one real (anonymized) trip to use as demo data.
11. Premium agent hours and time zone (weekdays).

---

## Landing v1.1 in the app (Phase 10, Dec 14 2026)

From the landing's `APP_HANDOFF.md`. What the app took, and where it differs from the landing:

- **Background:** the "horizon" glow (`--bg-horizon-*`) on `body::before`. One paper grain (64px PNG at 5%) on `body::after`. This replaces the old `.paper-texture` feTurbulence grain.
- **Tile washes:** `BentoTile` / `BentoLink` `wash` prop, using `--wash-*-1/2`. At most one per group. They are now on Home (Wallet), Wallet (dark), Membership status (dark) and the Trip hub (partner sites).
- **Elevation (app differs):** the landing is flat. The app keeps its raised cards and buttons (user decision, Phase 7). `--shadow-tile` points at `--shadow-card`.
- **Stagger (app differs):** 40ms (Phase 9), not the landing's 30ms.
- **Motion:**
  - **TextReveal:** page titles word by word and lead lines as a block, on every page or section change. Section headings (TileHeader and the large h2s) reveal as they scroll into view, or right away if already on screen. User decision on 2026-12-14; the landing plays titles only on the first visit.
  - **`.lift`:** 6px lift on clickable cards (pointer devices only), with 600ms in and 420ms out on `--ease-lux`.
  - **`swap-in`:** itinerary list ↔ map, FAQ answers, the revealed passport number.
  - **`route-draw`:** once per day change on the itinerary map.
  - **`stamp-in`:** "Recognized" / "Detected" after a scan.
  - **`ping-once`:** the bell's unread dot.
  - **`pop-in` / `notify-now` / `pin-pop` / `photo-place`:** defined and ready to use.
  - **Reduced motion:** a fade only for all of them. Reduced transparency removes blurs.
- **Hold to reveal:** passport and ID numbers in WL4. Hold 1s to show the number for 3s; this replaces Show/Hide.
- **Email or phone:** `lib/contact.ts` (`detectContactType`, `normalizeContact`) validates the profile phone. Sign-in stays email-only per PROTOTYPE_SPEC §7-A.
- **Text reveal everywhere** (user decision, Dec 14 2026): `shell/useAutoReveal.ts` reveals every h1–h4, p, dt/dd and span.block inside `<main>`, as a block from a soft blur. On screen when a page opens (2s window), it plays staggered 40ms (max 6 steps). Below the fold, it waits for scroll. Text that appears from an interaction shows at once. Skipped: controls, dialogs, live regions, swipe cards, chat threads and `[data-no-reveal]`. Reduced motion turns it off.
- **Washes on almost every card (user decision, Dec 14 2026, as on the landing):** surface tiles and card surfaces get `.tile-wash-auto`, which cycles sand → olive → mist → clay → slate by position, so cards side by side never share a tint. Navy tiles get the dark wash. Cards inside a washed card stay plain. `wash="none"` turns it off and a named wash pins it. The wash values are the landing's.
