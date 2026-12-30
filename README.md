# Rovai — traveler app prototype

A clickable prototype of the Rovai traveler app, built for the Tuesday reviews with Paz.
Accounts are real when Supabase is set up. Everything else (trips, wallet, payments, AI, maps) still runs on typed
mock data through mocked services, saved in the browser. The spec is [`docs/specs/PROTOTYPE_SPEC.md`](docs/specs/PROTOTYPE_SPEC.md); the brand is
[`docs/brand/BRAND.md`](docs/brand/BRAND.md) and [`src/styles/brand-tokens.css`](src/styles/brand-tokens.css).

How the team works: [`CONTRIBUTING.md`](CONTRIBUTING.md). Structure and next steps: [`docs/PLAN.md`](docs/PLAN.md) (both in Spanish).

## Run it

Requires Node 22+.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (also type-checks)
npm run start      # serve the build
npm run lint
npm test           # logic tests (node --test)
```

What still needs a backend is in [`docs/specs/NOTAS_API_BACKEND.txt`](docs/specs/NOTAS_API_BACKEND.txt) (Spanish).

**Without Supabase** the whole app is the demo. Sign in with `gonzalo@example.com` / `rovai-demo`. A first visit starts
signed in as Gonzalo, as in S2.

**With Supabase** (see [`CONTRIBUTING.md`](CONTRIBUTING.md)) people create real accounts, which start empty. The demo opens
from the Demo panel by choosing a scenario, and **Leave the demo** goes back to the account. Neither sees the other's data.

## The Demo panel

The **DEMO** stamp at the bottom left opens the review controls.
Add `?demo=off` to any URL to hide the stamp, for example when presenting.

| Control | What it does |
|---|---|
| **Scenarios S1–S11** | Each one loads a starting state and opens its first screen (PROTOTYPE_SPEC §5). |
| **Stress data (review only)** | Shows worst-case data: very long names, a 30-night trip with 40 activities, a trip with none, 50 documents and 24 alerts. Not part of the spec; it exists to break the UI. |
| **Reset** | Restores the seed data. Also removes accounts created here and saved scans. |
| **Plan** | Switches the signed-in user between Free, Member and Premium. |
| **Paid plans enabled** | Off is launch mode: memberships show "Opening soon" and Notify me (S11). |
| **Simulate offline** | Shows the offline banner. Actions that need the network fail; saved trips and the wallet still load. |
| **Force next request to fail** | One-shot. The next service call errors, so every error state can be reached. |
| **Today's date + time** | Moves the demo clock. **Reset** returns to the real date and time. |
| **Trip day 2 / Departure day** | Shown while a trip is under way. Jumps to day 2 at 11:40, or to departure morning with check-in open (S6). |
| **Simulate advisory change** | Switches Colombia between Level 3 and Level 2 and sends a notification (S7). |
| **Advance member status** | Moves the member trip one step: request received → planning → ready for review → confirmed (S4). |

Everything persists in `localStorage`, so a refresh keeps the demo where you left it.

### Every screen and state: `/dev/screens`

`/dev/screens` lists every screen ID from the spec with its route, spec section and review states.
Any screen can be forced into a state with `?state=…`, for example `/?state=traveling`,
`/wallet?state=empty` or `/trips/santorini-2027/swipe?state=end-of-deck`, without changing the data.
`/dev/components` shows the component library.

## Where things live

```
src/
  app/          Next.js routes. Thin page.tsx files that render a screen.
  features/     One folder per feature. auth is the first; the rest move here phase by phase (docs/PLAN.md).
  screens/      One folder per screen ID (H1Home, SWSwipe, WL4Document…). registry.ts lists them all.
  components/   Shared UI: Button, Sheet, Stamp, StylizedMap, shell (nav, headers), demo panel.
  services/     The only layer that reads or writes data. Mocked (see below).
  mocks/        Typed seed data: people, destinations, activities, hotels/transport options,
                documents, notifications, trips, and stress.ts (worst-case data).
  store/        db.ts (the persisted mock database), world.ts (whose data is open: the demo or a real account),
                demo.ts (Demo panel state),
                scenarios.ts (S1–S11 + Stress), actions.ts (load and reset).
  lib/          Pure logic: dates and prices, linkBuilders.ts (§8), itinerary.ts (§9, deterministic),
                travel.ts (today on a trip, check-in window), weather.ts (mock).
  styles/       globals.css + brand-tokens.css (brand colors, type, radii and motion).
public/brand/   Logos.
tests/          Logic tests (node --test).
docs/
  brand/        Brand guide and Paz's reference mockups.
  specs/        Prototype spec and backend notes.
  archive/      How the prototype was built: kit, prompt and phase reviews. Paths there are the old ones.
.claude/        Shared Claude Code skills, agents and launch config.
```

Screens never read the store. They call services through `useQuery(key, fetcher)` and `useAction(fn)`.

## Swapping in the real backend

Only `src/services/` needs to change.

- **`services/core.ts`** holds the mock transport. `request(fn, { network, latency })` runs `fn` against the in-memory
  database after 400–1200 ms. It honors "Simulate offline" and "Force next request to fail", and throws a
  `ServiceError` with a user-facing message. `write(recipe)` mutates that database.
- **Each service file** (`trips.ts`, `wallet.ts`, `member.ts`, `notifications.ts`, `plans.ts`,
  `advisories.ts`, `catalog.ts`, `users.ts`, `wizard.ts`) exports an object of async functions that return
  typed data from `src/lib/types.ts`. To connect the backend, replace each function body with a `fetch` to the
  API and keep the same signature and return type. Keep throwing `ServiceError` with the same codes so the
  screens' error states keep working.
- **`useQuery` / `useAction`** (`services/useQuery.ts`) are small hooks. Today they revalidate when the mock
  database changes. With a real API, point their revalidation at your cache (for example TanStack Query) and
  leave the screen code alone.
- **`services/demoActions.ts`** and the Demo panel exist only for reviews. Remove them, along with `store/scenarios.ts`,
  `mocks/` and `/dev/*`, once real data is flowing.
- **Things the mocks fake that a backend must own:** document reading (WL2/WL3 return canned fields),
  the itinerary generator (`lib/itinerary.ts`), weather (`lib/weather.ts`), travel advisory levels
  (`services/advisories.ts`), member status changes, the advisor and agent replies, and partner links
  (`lib/linkBuilders.ts`, formats to verify before launch, PROTOTYPE_SPEC §8).

## Review notes

`docs/archive/review/phase-N/` holds each phase's brief (decisions, assumptions marked [A], verification) and
screenshots at 390 px and 1440 px. `docs/archive/review/scenarios/` has one set per scenario.
