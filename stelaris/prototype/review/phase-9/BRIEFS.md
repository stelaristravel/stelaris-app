# Phase 9: Premium motion and finish (both brands)

Requested by the user on 2026-12-12: make the app feel premium, smooth and "wow" in both Rovai and Estelaris. Everything stays inside BRAND §11: transform and opacity only, ease-soft, no bounce, and every effect has a reduced-motion version. The changes are shared, so both brands get them.

## What changed

1. **Sliding highlights** (`lib/motion.ts`: spring 340ms, no bounce): the tab underline, the segmented-control pill, the bottom-nav pill and the sidebar highlight now glide to the new spot instead of jumping. Under reduced motion they move instantly.
2. **Page transition:** when the screen changes, `<main>` fades in and rises 6px over 320ms. It uses WAAPI, so no transform is left behind once it ends. Changing only the query (tabs, filters) doesn't replay it.
3. **Staggered arrival** (`.stagger-in`): the Home bento, the trip cards, the wallet, the proposal sections and the notification rows rise in 40ms apart, at most 6 steps. Content is never hidden if the animation doesn't run.
4. **Photos** (`components/Photo.tsx`): every photo fades in and settles from 1.03 once loaded, over the sunken frame. If loading fails, it still turns visible. Estelaris uses a cooler photo grade with no sepia.
5. **Tactile buttons:**
   - Primary, inverse and solid destructive buttons have a lit top edge and a short contact shadow (`shadow-button`). It deepens on hover and sinks inward on press, on top of the existing .98 press scale.
   - Secondary buttons get a quiet version of the same.
6. **Finish:**
   - Smooth scrolling for anchors (`data-scroll-behavior="smooth"`, so Next keeps route changes instant).
   - `text-wrap: pretty` on body text, which avoids lone last words.
   - A 2px blur on the scrim behind sheets and dialogs.

## Verified

Checked in the browser in Estelaris and Rovai:
- The bottom-nav pill slides −62px → 0 when moving to Trips, and the page fades in (opacity 0.08 → 1).
- The Trips tab underline slides; 6 trip cards arrive staggered.
- Units → the pill glides.
- All photos end at `data-loaded=true`.
- The Preferences toast shows the check.
- `tsc`, `eslint`, `npm run build` and the detector are clean. The only console errors are left over from the dev server restart and HMR.
- The brand was left on Estelaris, as the user had chosen it.

Reduced motion was not toggled live in this session. The CSS and `useReducedMotion` paths are in place.

**Approved by the user on 2026-12-12.**
