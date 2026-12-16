# Phase 10: landing v1.1 handoff

Source: `rovai-landing/brand/APP_HANDOFF.md` (Dec 14 2026). The user's decisions:
- the second brand is named Stelaris;
- Rovai keeps its raised cards and buttons;
- only what the app lacks is ported; the app's own screens stay.

## What to review
1. **Profile → Preferences → App brand:**
   - switch Rovai ↔ Stelaris;
   - the marks are the landing's vectors; the title and the theme-color follow the brand.
2. **Background:** a soft glow rises from the bottom of every screen (olive in Rovai, periwinkle in Stelaris), with one fine grain.
3. **Washes:**
   - Home: the Wallet tile, in sand;
   - Wallet: the olive tile;
   - Membership status: the olive tile;
   - Trip hub (Free plan): "Book on partner sites", in mist.
4. **Text reveal:**
   - every page or section change: the title comes into focus word by word and the line below it follows;
   - inner screens: the title reveals as a block;
   - scrolling down: section headings reveal as they come into view.
5. **Hover (mouse):**
   - trip cards, the Home tiles and the trip-hub day cards rise 6px slowly;
   - they settle back a little faster.
6. **Itinerary:** list ↔ map swaps with a short fade; on the map, each day change draws the route once.
7. **Wallet → Passport:** hold "Hold to show" for 1s → the number shows for 3s and masks itself again.
8. **Wallet → Add document → sample passport:** a "Recognized" stamp lands on the document.
9. **Help:** FAQ answers open with a short swap-in.
10. **Profile → Personal information:** a malformed phone shows an error.

Checks: tsc, eslint, `next build`, design detector `[]`, no console errors, Stelaris migration from `app-brand`.
11. **All text** (titles, subtitles, paragraphs, row titles): it comes into focus when a screen opens, and as you scroll down. Swipe cards and chat stay still.
12. **Washes:** almost every card has a very soft tint, a different one per card (sand, sage, mist, peach, lavender), as on the landing.
13. **Home → Recommended:**
    - a manual slider: the ‹ › arrows or ← → move it; the cards fit the tile exactly (2 on mobile, 3 on desktop, 4 when wide) and the counter reads "1–3 of 5";
    - each card can be liked or skipped: drag right or left, or use the ♥ / ✕ buttons;
    - a skip leaves with an Undo toast;
    - likes and skips are saved on the traveler (`taste`): the next visit puts liked places first, then the nearest ones, and skipped places don't come back;
    - when everything has been skipped, "Show skipped places again" brings them back.

