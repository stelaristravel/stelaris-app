# Phase 7: Cards, texture and confirmation motion

Added after Phase 6 at the user's request (2026-12-12). It changes two BRAND.md rules; the user chose both options:
- **Cards get a soft resting shadow** (was: flat at rest).
- **Paper texture on every app screen** (was: landing hero and large empty areas only).

BRAND.md §3 (signature details 1 and 6) and §8 (bento tiles, elevation) are updated, and `brand/tokens.css` is the master as always.

## What changed

1. **Card contrast**
   - New tokens: `--shadow-card` for cards at rest and `--shadow-card-hover` for pressable cards under the pointer. Both stay at or under 8px of blur, so the 1px hairline plus shadow never becomes a wide "ghost card".
   - Every surface card uses them: BentoTile, BentoLink, TripCard, the T2 day cards, Home recommended, M2 option cards, the wallet list, wizard panels, plans and the sidebar profile card.
   - Sunken tiles stay flat, because they sit in the paper. Floating layers keep `shadow-overlay` or `shadow-lift`.
2. **Background texture**
   - `.paper-texture` puts the paper color and an ink-tinted grain in one background image on `<html>` and the sidebar. The grain sits at 20% alpha and is fixed, so sticky bars stay aligned with it.
   - Cards, sheets and dialogs stay clean surfaces on top of it.
3. **Confirmation motion**
   - `ConfirmCheck` is a pale-olive disc that settles in over 220ms, then the tick draws itself over 280ms (delay 120ms, ease-soft).
   - Every success toast opens with it. Error toasts ("We couldn't…") show the warning triangle. Neutral notices (preview state, "Choose a destination first") keep no icon.
   - M2: when the traveler approves or asks for changes, the new status stamp lands like a passport stamp (scale 1.35 and −8°, settling flat in 220ms with no bounce). Nothing animates on first load.
   - With reduced motion, both are a plain fade. Both rest at their final state, so a frame that never animates still shows the check.

## Verified

- Home: the cards lift off the paper and the grain is visible on the background.
- M2: Pending → Approved. The old stamp leaves and the new one settles to `transform: none` and `opacity: 1`.
- Toasts:
  - "All notifications marked as read." and "Preferences saved." render `data-type="success"` with the check.
  - The ring runs `confirm-ring 0.22s`; the tick runs `confirm-tick 0.28s 0.12s`, with stroke-dashoffset going toward 0.
- `tsc`, `eslint`, `npm run build` and the impeccable detector are clean (0 findings).
- S4 was restored afterwards: 5 options pending, 4 unread.
- Not visually recorded: the Claude window was minimized, so the in-between animation frames could not be screenshotted. The states were checked through computed styles instead.

**Approved by the user on 2026-12-12.**

## Follow-up: soft relief on cards (2026-12-12)

The user asked for more lift, with a light neumorphic touch, while keeping the calm, minimal look.

- `shadow-card` now has four parts:
  - a polished top edge (inset 1px white);
  - light from the top-left (a white glow on the paper);
  - a contact shadow;
  - a short shadow down and to the right.
  All blurs stay at or under 8px.
- `shadow-card-dark` does the same on olive tiles, with a faint top edge.
- Pressable cards rise 1px on hover with a deeper shadow: BentoLink, TripCard, Home recommended and the T2 day cards.
- Verified at 676px on Home and M2. Hover gives translate -1px plus the hover shadow. `tsc`, `eslint`, build and the detector are clean.
