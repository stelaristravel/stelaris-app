# ROVAI — Brand Parameters & Style Guide

> **Document 1 of 3.** The single reference for how Rovai looks, sounds and behaves.
> Used by `rovai/landing` and `rovai/prototype`. Values live in `brand/tokens.css` — this file explains them.
> Owner: Santiago Arias (ADDSTRATEGIC) with María Paz (Rovai). Version 1.0 — December 8, 2026.
> Status: **proposed direction, pending Paz’s approval** (see §11).

---

## 1. Where everything lives

```
rovai/
├── brand/                     ← shared brand foundation (this folder)
│   ├── BRAND.md               ← this guide: the rules
│   ├── tokens.css             ← the values: colors, type, radius, motion (Tailwind v4 @theme)
│   ├── logo/                  ← logo files (olive + white; vector pending from Paz)
│   └── references/            ← original mockups from Paz: STRUCTURE ONLY, not style
├── landing/                   ← marketing site + waitlist (already built, separate project)
├── prototype/                 ← clickable front-end prototype of the app
│   └── PROTOTYPE_SPEC.md      ← the prototype spec (Next.js app)
└── prompts/RUN_PROTOTYPE.md   ← the execution prompt
```

**Rule:** colors, fonts, radii, shadows and motion come only from `tokens.css`. No hex values in components. If a value is missing, add it to `tokens.css` first.

---

## 2. Brand essentials

| | |
|---|---|
| **Name** | Rovai (always written “Rovai” in text; “ROVAI” only inside the logo lockup) |
| **Tagline** | Your journey, perfectly mapped. |
| **What it is** | A web app that keeps a whole trip in one place (AI-assisted planning, hotels and transport, a document wallet and a day-by-day timeline) with a real travel team behind it for members. |
| **Who it is for** | U.S.-based travelers who take several trips a year and want them organized: busy professionals, couples and families, and people who used to rely on a travel agent. |
| **Founder** | María Paz, a travel-industry professional who is now independent. |
| **Language** | English (v1). |
| **Plans** | Free · Member US$59.99/mo · Premium US$199.99/mo (paid plans switch on after the LLC and Florida Seller of Travel registration). |

**Positioning line:** *The calm, organized way to travel, planned by you or by us.*

---

## 3. Style concept — “Field Notes”

Most travel brands look alike: saturated blue skies, sunset hero photos, teal and coral gradients, big shadows, emoji. **Rovai deliberately goes the other way.**

Rovai should feel like a **well-kept travel journal or a leather passport folder**: quiet, warm, tidy and trustworthy. It is minimal, homey (*casero*) and professional at the same time.

| Rovai is | Rovai is not |
|---|---|
| Calm, sober, warm | Loud, hype, “adventure awaits!” |
| Olive, paper and ink | Teal/mint, ocean blue, neon, gradients |
| Bento grid of tidy tiles | Floating glass cards, heavy shadows |
| Serif headings + clean sans | Generic geometric sans everywhere |
| Real, natural photos used sparingly | Wall-to-wall stock sunsets |
| Hairlines, stamps, dashed route lines | 3D icons, emoji, colorful icon sets |

### Signature details (use them, but lightly)
1. **Bento grid.** Content sits in tiles of different sizes on one grid. Tiles have a 1px hairline border, `rounded-lg` and a soft resting shadow (`shadow-card`) that lifts them off the paper.
2. **Dashed route line.** It comes from the paper-plane path on the original logo. Use it to connect steps: how-it-works, the wizard stepper, the timeline, and the trip status.
3. **Passport stamp.** Small mono uppercase labels with an outlined border (`.stamp`). Use them for statuses, tags and “Early access”.
4. **Postcard photos.** Photos sit in a thin surface-colored mat (6px), `rounded-md`, sometimes with a stamp overlapping a corner.
5. **Monospace for codes.** Use mono for confirmation numbers, flight codes, passport numbers (masked) and booking references.
6. **Paper grain.** A subtle texture. On the landing: `.paper-grain` on the hero and large empty areas. In the app: `.paper-texture` is the page background on every screen. Never inside tiles, cards or sheets: they stay clean surfaces on top of the paper.

---

## 4. Color

Olive and warm paper whites carry 90% of every screen. Ink is for text. Clay is the single warm accent.

| Role | Token | Hex | Use |
|---|---|---|---|
| Page background | `paper` | `#F6F4EE` | Every page and app background |
| Card / tile | `surface` | `#FFFEFB` | Bento tiles, cards, sheets, inputs |
| Well | `sunken` | `#EEEBE2` | Segmented control track, inactive areas, skeletons |
| Hairline | `line` | `#E2DED3` | Borders and dividers (1px) |
| Hairline strong | `line-strong` | `#CFCAB9` | Hover borders, input borders |
| Text | `ink` | `#1E2117` | Headings and body |
| Text secondary | `ink-2` | `#4A4E40` | Supporting text, icons |
| Text meta | `ink-3` | `#686C5D` | Captions, timestamps, placeholders |
| **Brand** | `olive-600` | `#565F2D` | Primary buttons, links, active nav, logo |
| Brand core | `olive-500` | `#6C763A` | Illustrations, charts, progress |
| Brand dark | `olive-700` | `#434A24` | Pressed state, dark brand blocks (footer, CTA band) |
| Brand tints | `olive-50…200` | `#F3F4EA…#C9CFA6` | Selected rows, chips, highlights |
| Accent | `clay` | `#B4643C` | Like/heart, “new” dot, one highlight per view. Never small text |
| Stamp fill | `sand` | `#E4D8BF` | Stamp/tag fills, postcard mats on dark |

**Status:**
- **success:** olive.
- **warning:** `#7D5D0E` on `#F5ECD6`.
- **danger:** `#A33F2C` on `#F6E3DE`.
- **info:** `#4F6070` on `#E5EAEE`.

**Travel advisory levels:**

| Level | Meaning | Color |
|---|---|---|
| 1 | Exercise normal precautions | olive |
| 2 | Exercise increased caution | ochre |
| 3 | Reconsider travel | clay |
| 4 | Do not travel | brick |

**Proportion guide per screen:** ~70% paper/surface · ~20% ink · ~8% olive · ≤2% clay.

**Contrast (checked, WCAG AA):**
- ink/paper 14.9:1
- ink-2/paper 7.8:1
- ink-3/paper 4.9:1
- white/olive-600 6.8:1
- olive-600/paper 6.2:1
- warning 5.2:1
- danger 5.1:1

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

The mark is a **compass rose with a location pin**, inside a fine ring, with the **ROVAI** wordmark in spaced serif capitals.

| Version | File | Use on |
|---|---|---|
| Olive | `logo/rovai-logo-olive.png` | paper, surface, any light background (default) |
| White | `logo/rovai-logo-white.png` | olive-700/800, ink, photos with a dark overlay |

- **Color change:** the original files are mint green. In this direction the logo is **olive-600**. Paz needs to approve this recolor.
- **Files are temporary:** the current PNGs were recolored from a small raster. **We need the original vector (SVG/AI/PDF) from Paz** before launch.
- **Clear space:** keep at least the height of the pin head on every side.
- **Minimum size:** mark alone 24px; full lockup 96px wide.
- **App header:** the mark alone (28–32px) plus “Rovai” set in Fraunces. Use the full lockup only on the landing hero, auth screens and footer.
- **Don’t:**
  - use mint/teal or gradients;
  - add shadows or outlines;
  - stretch or rotate the logo;
  - put it on busy photos without an overlay;
  - recreate the wordmark in another font.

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
- **Elevation:** two levels. `shadow-card` (≤8px blur) for tiles and cards resting on the paper: a soft relief with a polished top edge, light from the top-left and a short shadow down-right (`shadow-card-dark` on olive tiles); `shadow-overlay` for things that float: menus, sheets, dialogs, toasts and the swipe card. Never pair a border with a wide (16px+) shadow.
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
| **Tabs** | Text tabs with a 2px olive underline on the active tab |
| **Stepper** | Numbered circles joined by a dashed route line; done = olive fill + check |
| **List row** | 56–64px, leading icon in a 36px `bg-olive-50` circle, trailing chevron |
| **Bento tile** | See §7 |
| **Sheet / dialog** | `bg-surface rounded-xl shadow-overlay`; mobile sheets slide up from the bottom |
| **Toast** | Ink background, white text, bottom-center, 4s (Sonner is fine) |
| **Empty state** | Fraunces title + one line + one primary action + a small line illustration (olive, 1.5px stroke) |
| **Skeleton** | `bg-sunken` blocks with a soft shimmer (respects reduced motion) |

- **Icons:** Lucide, 1.5px stroke, 20px (16px in dense lists), `ink-2`. Status icons sit in tinted circles (e.g. `bg-olive-50 text-olive-600`).
- **The old mockups’ multicolor icons (red, blue, orange) are replaced** by this monochrome approach.

---

## 9. Imagery

- **Style:**
  - real travel photography with natural, warm light;
  - quiet places and textures (streets, tables, windows, landscapes);
  - people seen from behind or in detail, never posed stock smiles.
- **Grade:** slightly desaturated (~15%) with a warm tone, so photos sit comfortably next to olive.
- **Framing:** postcard style inside tiles. Never full-bleed behind text unless there is an ink overlay at ≥60%.
- **Prototype:** Unsplash placeholders, credited in code comments. Launch photos need licensing or Paz’s own photos.
- **Maps:** a stylized flat SVG map (paper background, olive route, ink pins). No live map in the prototype.
- **Illustrations:** thin line drawings (1.5px olive), sparse. No 3D, no blobs.

---

## 10. Voice & copy

Rovai speaks like **a well-traveled friend who keeps your papers in order**: calm, warm, precise and brief.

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
- Let Rovai handle it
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
1. The “Field Notes” direction: olive + paper, bento grid, serif headings.
2. Recoloring the logo from mint to olive.
3. The fonts: Fraunces + Instrument Sans + JetBrains Mono.

**To send:**
4. Original logo files in vector (SVG, AI or PDF).
5. Founder photo and a short bio / founding story (landing “Who we are”).
6. Photos she owns or prefers, or approval to use licensed stock.
7. Contact email, social handles and the legal name for the footer.
8. Whether planned prices are shown on the landing or listed as “coming soon”.
9. Her vocabulary for trip statuses and the steps of the member process.
10. Destinations and activities she wants featured, and one real (anonymized) trip to use as demo data.
11. Premium agent hours and time zone (weekdays).

---

## Alternate brand: Stelaris (preview)

The prototype can be shown under a second name, **Stelaris**. Switch it in **Profile → Preferences → App brand**; Rovai stays the default. Only the name, the logo and the palette change. Layout, type, radii, motion, the shadows, the paper texture and every flow are shared.

- **Palette:** matte navy instead of olive. The token names stay `olive-*`, so components don't change. The values live in `tokens.css` under `:root[data-brand="stelaris"]`.
  - Primary navy: `#34486A`, pressed `#263857`.
  - Cool mist paper: `#F1F2F4`, surface `#FCFCFD`.
  - Ink: `#141A24`.
  - Champagne chips: `#E6E0D4`.
  - Muted brass accent: `#9C7A4C` (dots only, never text).
  - Green success: `#3D6656`.
  - The grain is tinted navy, and the shadows use navy-ink.
- **Contrast (checked):**

  | Pair | Ratio |
  |---|---|
  | ink-3 on paper | 5.1:1 |
  | white on primary | 9.2:1 |
  | primary on surface | 9.0:1 |
  | stamp ink on surface | 11.5:1 |
- **Logo:** a placeholder drawn in code: a thin ring around a four-point star, with "Stelaris" in Fraunces. It is not a final mark.

## Landing v1.1 in the app (Phase 10, Dec 14 2026)

From `rovai-landing/brand/APP_HANDOFF.md`. What the app took, and where it differs from the landing:

- **Second brand is Stelaris** (formerly Estelaris). `data-brand="stelaris"` on `<html>`, set before hydration in `instrumentation-client.ts`. The choice is saved under `rovai.brand`. A legacy `app-brand` / `"estelaris"` value is migrated.
- **Marks:** the landing's vector traces (`BrandMarks.tsx`). Both are rendered and `[data-brand-only]` shows one. The full Rovai lockup on auth screens is still the raster.
- **Background:** the "horizon" glow (`--bg-horizon-*`, per brand) on `body::before`. One paper grain (64px PNG at 5%) on `body::after`. This replaces the old `.paper-texture` feTurbulence grain.
- **Tile washes:** `BentoTile` / `BentoLink` `wash` prop, using `--wash-*-1/2` per brand. At most one per group. They are now on Home (Wallet), Wallet (olive), Membership status (olive) and the Trip hub (partner sites).
- **Elevation (app differs):** the landing keeps Rovai flat. The app keeps Rovai's raised cards and buttons (user decision, Phase 7). `--shadow-tile` points at `--shadow-card`.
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
- **Washes on almost every card (user decision, Dec 14 2026, as on the landing):** surface tiles and card surfaces get `.tile-wash-auto`, which cycles sand → olive → mist → clay → slate by position, so cards side by side never share a tint. Olive tiles get the dark wash. Cards inside a washed card stay plain. `wash="none"` turns it off and a named wash pins it. The wash values are the landing's, the same for both brands.
