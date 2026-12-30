# Stelaris — Prototype Flow Spec (traveler app)

> **Document 3 of 3.** Every screen, button, state and scenario of the clickable prototype.
> Brand rules: `../brand/BRAND.md` · Values: `src/styles/brand-tokens.css` · Structure reference (not style): `../brand/references/old-mockups-light.png`.
> Stack: Next.js (App Router) · React · TypeScript · Tailwind CSS v4.
> Scope: **front end only.** There is no backend, no real accounts, payments, AI or maps: everything runs on mock data.

---

## 1. What this prototype is for

We review it with Paz **every Tuesday**. In each session we must be able to:
- walk the full flow screen by screen;
- change, add, remove or reorder steps quickly;
- check every button, label, state and visual detail;
- switch between **scenarios** (Free, Member, Premium, on-trip, alerts, errors) without code changes.

It is **one app with one continuous flow**. Scenarios are just different starting states of that same app, chosen from a **Demo panel**.

**Out of scope here:** the internal worker portal (next prototype), real authentication, payments, AI, maps, emails and push notifications.

---

## 2. Stack & architecture

- **Stack:** **Next.js (App Router)** · React · TypeScript · Tailwind CSS v4. Node 22+.
- **Routing:** Next.js file-based routes in `src/app/`. Route params in this spec are written `/trips/:id`; in Next.js that is `src/app/trips/[id]/page.tsx`. Keep `page.tsx` files thin: they render a screen component from `src/screens/`.
- **Front end only in Next.js terms:** no API routes, no Server Actions, no database, no middleware auth. Screens that use the store are Client Components (`'use client'`). The persisted store loads from `localStorage` **after mount**, to avoid hydration mismatches.
- **Brand files:** the values live in `src/styles/brand-tokens.css` and the logos in `public/brand/`. Both are edited in place; there are no copies.
- **Fonts:** `next/font/google` (Fraunces with the `opsz`, `SOFT` and `WONK` axes, Instrument Sans, JetBrains Mono), exposed as CSS variables and mapped to `--font-display`, `--font-sans` and `--font-mono`.
- **Images:** `next/image`, with `images.remotePatterns` allowing `images.unsplash.com` for the placeholders.
- **Icons:** `lucide-react`.
- **Optional libraries:** `motion`, only for the swipe drag and sheets; `sonner` for toasts.
- **State:** one store (React context + reducer, or Zustand), persisted to `localStorage` so a refresh keeps the demo. **Reset** in the Demo panel restores the seed data.
- **Mock data:** typed seed files in `src/mocks/`. The fake “services” live in `src/services/`, return Promises with 400–1200ms latency and can be forced to fail from the Demo panel. When the backend arrives later, only `src/services/` changes.
- **Design base:** mobile 390px. On desktop (≥1024px) the same screens get a left sidebar and a wider bento layout, as in the reference mockups.

```
public/brand/   (logos)
  src/
  app/          (Next.js routes + layout.tsx with providers, AppShell and DemoPanel)
  screens/      (one folder per screen ID below; imported by the page.tsx files)
  styles/       (globals.css, brand-tokens.css)
  components/   (Button, Input, Chip, Stamp, BentoTile, Stepper, SegmentedControl, Tabs, Sheet, Dialog, ListRow, EmptyState, Skeleton, SwipeCard, RouteLine, StylizedMap, ...)
  services/     (auth, trips, itinerary, wallet, notifications, plans, advisories, links) ← mocked
  mocks/        (destinations, activities, hotels, transport, documents, notifications, users, trips)
  store/        (state, actions, selectors, scenarios.ts)
  lib/          (format dates/prices, linkBuilders.ts, ids)
```

---

## 3. App shell & navigation

**Mobile bottom nav (5 slots):**
- Home
- Trips
- **+ (Plan a trip)**: a raised olive circle in the center
- Wallet
- Profile

The **Notifications** bell sits in the top header, with a clay dot when there are unread items.

**Desktop sidebar:**
- Stelaris mark + “Stelaris”;
- Home · Trips · Wallet · Notifications · Profile;
- a **Plan a trip** button;
- at the bottom: the plan stamp (FREE / MEMBER / PREMIUM) and the user’s avatar.

> **Change from the old mockups:** they had Explore, Bookings, Support and Settings as separate items. To keep the MVP simple:
> - **Explore** lives on Home (recommendations);
> - **Bookings** live inside each trip and in Wallet;
> - **Support** lives under Profile;
> - **Settings** is Profile.
>
> **Confirm with Paz.**

**Header (inner screens):** back arrow · title · optional action on the right.

---

## 4. Data model (mock)

```ts
type Plan = 'free' | 'member' | 'premium';
type User = { id; firstName; lastName; email; avatarUrl?; homeAirports: string[]; plan: Plan; interests: Interest[]; companions: Companion[]; loyalty: LoyaltyProgram[] };
type Companion = { id; name; relation: 'partner'|'child'|'friend'|'family'|'colleague'; age?; ageOn? }; // age only under 18, as of ageOn
type Interest = 'food'|'culture'|'nature'|'nightlife'|'wellness'|'adventure'|'shopping'|'history'|'art'|'beaches';
type Destination = { id; city; country; countryCode; airportCode; heroPhoto; advisoryLevel: 1|2|3|4; coords: [x:number, y:number] /* 0–1 on the stylized map */ };
type Activity = { id; destinationId; title; area: string; category: Interest; durationMin: number; opens?: string; closes?: string; photo; blurb; priceHint?: '$'|'$$'|'$$$'; coords: [number, number] };
type TripStatus = 'draft'|'planned'            // self-service
  | 'request_received'|'planning'|'ready_for_review'|'changes_requested'|'booking'|'confirmed' // member
  | 'traveling'|'completed';
type Trip = { id; destinationId; startDate; endDate; travelers: { adults: number; children: number; companionIds: string[] }; preferences: { interests: Interest[]; pace: 'relaxed'|'balanced'|'packed'; budget: '$'|'$$'|'$$$' }; likedActivityIds; skippedActivityIds; itinerary: ItineraryDay[]; hotel?: Selection; transport: Selection[]; mode: 'self'|'team'; status: TripStatus; statusHistory: { status; at }[]; proposal?: Proposal; messages: Message[] };
type ItineraryDay = { date; items: ItineraryItem[] };
type ItineraryItem = { id; time: string; kind: 'activity'|'meal'|'transfer'|'checkin'|'flight'|'free'; title; area?; activityId?; travelFromPrev?: string /* "12 min walk" */ };
type Option = { id; kind: 'flight'|'hotel'|'car'|'transfer'|'bikes'; title; subtitle; price: number; unit: 'total'|'night'|'day'; perks?: string[]; photo?; state: 'pending'|'approved'|'changes_requested'; note?: string };
type Proposal = { sentAt; advisorName: string; options: Option[] };
type WalletDoc = { id; type: 'passport'|'visa'|'id'|'boarding_pass'|'booking'|'insurance'|'vaccine'|'loyalty'|'other'; title; holder; number /* stored masked for display */; issuedBy?; expiresAt?; tripId?; fileThumb; addedBy: 'user'|'team' };
type Notification = { id; kind: 'checkin'|'trip_reminder'|'weather'|'doc_expiry'|'advisory'|'proposal'|'booking_confirmed'|'message'|'account'; title; body; at; read: boolean; link: string };
```

**Seed destinations:**
- Santorini (GR, level 2)
- London (GB, level 2)
- Lisbon (PT, level 1)
- Kyoto (JP, level 1)
- Mexico City (MX, level 2)
- Cartagena (CO, level 3)

These are demo values; the real levels come from the State Dept. feed later.

**Activities:** about 12 each for Santorini and London, about 6 for the others. Each has an area, opening hours and coordinates on the stylized map.

---

## 5. Scenarios (Demo panel)

Each scenario is a **starting state + starting route** for the same app.

| # | Scenario | User & state | Starts at | What it demonstrates |
|---|---|---|---|---|
| **S1** | **First trip (Free, self-service)** | New visitor, no account | `/welcome` | Sign up → onboarding → empty home → wizard → swipe → run → itinerary → hotels (partner links) → transport → Save trip → trip hub → timeline → add passport by scan → notifications |
| **S2** | **Returning traveler (Free)** | Gonzalo, Santorini May 20–27 planned | `/sign-in` | Sign in → populated home → trip hub → itinerary list/map → edit an item → wallet |
| **S3** | **Upgrade to Member** | Gonzalo (Free), London draft | `/trips/london/review` | “Let Stelaris handle it” → plans → demo checkout → request sent → status “Request received” → advisor message arrives |
| **S4** | **Member proposal review** *(Paz’s London case)* | Member, London: flight + hotel + car + bikes, status `ready_for_review` | `/notifications` | Proposal ready → review options → approve flight & hotel, request changes on car → status `changes_requested` → (Demo: advance) → `booking` → `confirmed` → confirmations auto-filed in Wallet |
| **S5** | **Premium agent** | Premium user | `/` | Agent tile on home → message the agent → labeled automatic replies, any time, any day |
| **S6** | **On the trip** | Santorini, today = day 2, status `traveling` | `/` | Home switches to “Today” → next item → check-in in 24h banner → weather → boarding pass in one tap |
| **S7** | **Travel advisory** | Free, creating a trip to Cartagena (level 3) | `/trips/new/destination` | Advisory notice in the wizard → trip tag → advisory sheet with official link → simulated level-change notification |
| **S8** | **Wallet edge cases** | Free, Santorini trip | `/wallet` | Passport expiring < 6 months after trip end → warning · unrecognized document → choose type · upload fails → retry · duplicate detected |
| **S9** | **Empty, loading & error states** | Fresh account | `/` | No trips · no notifications · no activities left · itinerary run fails → retry · offline banner |
| **S10** | **Account access** | Existing account | `/sign-in` | Wrong password · forgot password → email sent · social buttons (mock) |
| **S11** | **Launch mode: paid plans off** | Free | `/plans` | Memberships shown as “Opening soon” + “Notify me” (real state until LLC + Seller of Travel) |

**Demo panel** (floating “Demo” stamp button, bottom-left; hidden with `?demo=off`):
- Scenario list (S1–S11) · **Reset data**.
- Toggles:
  - Plan: Free / Member / Premium;
  - Paid plans enabled;
  - Simulate offline;
  - Force next request to fail;
  - Today’s date (for S6).
- A note on top says what the panel is for: only for reviewing, travelers won’t have it.
- **Advance member status** button (S4).
- Link to **Screen index** `/dev/screens`: a grid of every screen in every state, for quick review in meetings.

---

## 6. Master flow

```
/welcome ─► Sign up ─► Onboarding (3) ─► Home
                                          │
                     ┌────── Plan a trip (+) ◄────────────┐
                     ▼                                     │
   Wizard: Destination ─► Dates ─► Travelers ─► Preferences
                     ▼
   Swipe activities ─► Running… ─► Itinerary (list ⇄ map)
                     ▼
   Hotels ─► Transport ─► Review & save
                     │
      ┌──────────────┴───────────────┐
      ▼                              ▼
 Save trip (Free, book       Let Stelaris handle it ─► Plans ─► Checkout (demo)
 on partner sites)                   │  (or “Opening soon” if paid plans off)
      │                              ▼
      │                   Request received ─► Planning ─► Ready for review
      │                              │  approve / request changes
      │                              ▼
      │                   Booking ─► Confirmed (docs auto-filed in Wallet)
      └──────────────┬───────────────┘
                     ▼
   Trip hub ─► Timeline · Wallet · Notifications ─► Traveling ─► Completed
```

---

## 7. Screens, contents and buttons

Notation: **[Primary]**, [Secondary], (ghost/link). “→” = where it goes / what happens.

### A. Access

**A1 · Welcome / Sign in** `/welcome`, `/sign-in`
- **Layout:** split bento (desktop). Left: a postcard photo tile + full logo lockup + tagline. Right: the form. On mobile the photo becomes a short band on top.
- **Fields:** Email · Password (show/hide).
- **Buttons:**
  - **[Sign in]** → Home. Wrong password → inline error “That email and password don’t match.”
  - (Forgot password?) → A3.
  - [Continue with Google] [Apple] [Facebook] → mock: 800ms → Home, or → Onboarding for a new user.
  - (Create an account) → A2.
- **Option:** “Remember me” checkbox.
- **(Skip)** → Home, without an account. A note says the demo has no real accounts and that Google, Apple and Facebook aren’t connected.

**A2 · Create account** `/sign-up`
- **Fields:** first name, last name, email, password (with strength hint).
- **Consent:** checkbox “I agree to the Terms and Privacy Policy” (links open placeholder pages).
- **Buttons:**
  - **[Create account]** → A4.
  - Social buttons → A4.
  - (I already have an account) → A1.

**A3 · Forgot password** `/forgot-password`
- **Field:** email.
- **Buttons:**
  - **[Send reset link]** → success state: “Check your inbox. We sent a link to {email}.”
  - (Back to sign in) → A1.

**A4 · Onboarding (3 short steps)** `/onboarding/:step`, all skippable. Uses the stepper with the dashed route line.
1. **“How full do you like your days?”:** pace in hours of activities a day. Relaxed (less than 4), Balanced (5–7) or Packed (8 or more). It’s the starting pace of each trip.
2. **“Who do you usually travel with?”:** Solo / Partner / Family / Friends, plus optionally adding companions: name, relation and age. Anyone under 18 needs their age, whatever the relation; “18 or over” for the rest.
3. **“Which airports do you fly from?”:** pick up to 5. Airport search by country, city, airport or code (mock list of main airports). They pre-fill the partner flight links, which take one airport: the first, or another one chosen on the trip.

- **Buttons:** **[Continue]** · (Skip) · last step **[Start planning]** → Home.

### B. Home

**H1 · Home** `/`
- **Header:** “Good morning, Gonzalo”. Fraunces, time-aware greeting, no emoji.
- **Bento layout:**

| Tile | Size | Content | Actions |
|---|---|---|---|
| Next trip | 2×2 | Postcard photo + destination + dates + countdown stamp (“IN 12 DAYS”) + status stamp + advisory tag if level ≥ 2 | Tap → Trip hub |
| Plan a trip | 1×1 | Olive tile | **[Plan a trip]** → W1 |
| Wallet | 1×1 | Document count + next expiring doc | → Wallet |
| Alerts | 2×1 | Latest 2 notifications | → N1 |
| Recommended | 2×1 | Carousel of 4 destination postcards | Card → W1 with the destination pre-filled · (See all) |
| Your agent | 2×1 | Premium only: agent photo, name, “Write any time, any day.” | [Message Ana] → M4 |

**States:**
- **Empty (S9/S1):** the Next trip tile becomes an empty state: “No trips yet. Where to first?” **[Plan a trip]**.
- **Traveling (S6):** the Next trip tile becomes **Today**: current/next item with its time, a weather chip, and a check-in banner when ≤ 24h (“Check-in is open for AA123” [Open boarding pass]).

### C. Plan a trip — wizard

Header: back · “Plan a trip” · (Save draft). The stepper shows 4 steps joined by the dashed route line.

**W1 · Destination** `/trips/new/destination`
- **Content:**
  - search field (mock autocomplete over the seed destinations, with “No results” state);
  - **Popular destinations** grid (postcards).
- **Advisory (S7):** selecting a destination with level ≥ 2 shows an inline tile: stamp `LEVEL 3 · RECONSIDER TRAVEL` + “The U.S. State Department has an advisory for Colombia.” + (Read the advisory) → AD1. It is informational and never blocks.
- **Buttons:** **[Next: dates]**, disabled until a destination is chosen.

**W2 · Dates** `/trips/new/dates`
- **Content:**
  - range calendar (2 months on desktop, 1 on mobile);
  - a “Flexible dates” toggle, which shows a ±3 days stamp;
  - a nights counter.
- **Validation:** end after start; max 30 nights.
- **Buttons:** **[Next: travelers]** · (Back).

**W3 · Travelers** `/trips/new/travelers`
- **Content:**
  - steppers for adults (min 1) and children;
  - saved companions as selectable chips;
  - (+ Add companion) → sheet with name, relation and age. Anyone under 18 counts as a child;
  - an age for each child, required.
- **Buttons:** **[Next: preferences]**. It doesn’t continue while an age is missing; it says how many and marks each one.

**W4 · Preferences** `/trips/new/preferences`
- **Content:**
  - interests (pre-filled from the profile);
  - pace (pre-filled from onboarding): a slider that adds hours to the right. Relaxed less than 4 h, Balanced 5–7 h, Packed 8 h or more of activities a day; the slider points are 3, 5 and 8 h;
  - budget: $ / $$ / $$$. The middle one is “A mix of both”: some street food and free sights combined with tasting menus and private tours.
- **Buttons:** **[Start swiping]** → S1 screen (creates a `draft` trip).

### D. Swipe & itinerary

**SW · Swipe activities** `/trips/:id/swipe`
- **Header:** “Tell us what you love” + a progress bar “5 / 12”.
- **Card:** photo, title, area, category stamp, duration, price hint.
- **Gestures:** drag right = keep, left = skip; keyboard → / ←.
- **Buttons:**
  - (✕ Skip);
  - (i), which opens a details sheet with blurb, hours, area and a mini map;
  - **(♥ Keep)** in clay;
  - (↶ Undo last);
  - **[Run itinerary]**, a sticky bottom button enabled after 3 keeps (label “Keep at least 3 to run” while disabled).
- **End of deck:** “That’s everything for {city}.” **[Run itinerary]** · (Start over).

**G1 · Running** `/trips/:id/running`
- **Loading:** 2–3s. The dashed route line draws between pins on the stylized map, with copy cycling “Grouping by neighborhood… Checking opening hours… Balancing your days…”.
- **Failure (forced, offline or over 12 s):** “We couldn’t build your itinerary.” **[Try again]** · (Edit choices).

**I1 · Itinerary** `/trips/:id/itinerary`
- **Header:** destination + dates · segmented control **Itinerary | Map**.
- **List view:**
  - days as collapsible sections (“Day 1 · Thu, May 20”);
  - items with time, icon, title and area, with the travel time between items (“12 min walk”) on the dashed route line.
- **Map view:** the stylized SVG map with numbered pins per day, a day filter chip row (plus **Total trip**: every attraction still to do, by day) and the route line.
- **Item actions:** tap → sheet with details and buttons:
  - [Directions] and [Copy address] for a driver, when the place is known;
  - [Move to another day];
  - [Change time];
  - (Remove), which shows a toast with **Undo**.
- **Buttons:**
  - (+ Add activity) → sheet listing skipped activities;
  - (Re-run), with a confirm dialog;
  - **[Next: hotels]**.

### E. Hotels & transport

**HT · Hotels** `/trips/:id/hotels`

*Free (self-service):*
- **Top tile “Book on partner sites”:**
  - buttons [Google Hotels] [Expedia], external links pre-filled with city, dates and guests from `linkBuilders.ts`;
  - they open in a new tab, with a note “You’ll book on their site.”
- **Below: “Good areas to stay”**, 3 neighborhood tiles with why each fits the itinerary. Informational, no prices.
- **(Already booked?) [Add booking]** → WL2 (upload confirmation).

*Member / Premium (S4):*
- **List of options loaded by the Stelaris team:**
  - filter chips: All / Luxury / Mid-range / Budget;
  - cards with photo, name, area, perks stamps (e.g. `BREAKFAST`, `VIP`), price per night and a state stamp.
- **Buttons per option:** **[Approve]** · [Request changes], which opens a sheet with a required note.
- (View on map) toggles to the map view.

*Everyone:*
- **“Hotels by country”:** a country select (the trip’s country first) and five well-known hotels, each linked to its own website in a new tab (`mocks/hotels.ts`). Not a ranking, no prices. A starting list until the team loads its own.

**TR · Transport** `/trips/:id/transport`
- **Section “Getting there”:**
  - Free: [Google Flights] [Skyscanner], pre-filled with one of their airports → destination, dates and passengers;
  - Member: flight option cards with Approve / Request changes.
- **Section “Getting around”:**
  - category chips: Transfer · Car rental · Bikes · Public transport;
  - Free: tips + partner links;
  - Member: option cards (e.g. “Compact car · 7 days · $210”, “City bikes · 3 days”).
- **Pick-up tile:** “Pick-up May 20 · 10:00 AM · Santorini Airport” · (Change).
- **Buttons:** **[Continue]** → RV.

**RV · Review & save** `/trips/:id/review`
- **Summary bento:** trip tile · itinerary (days and activity count) · hotel · transport · documents needed (“Passport valid until at least Nov 2027”).
- **Two-path choice (Free users):**

| Path | Content | Button | Goes to |
|---|---|---|---|
| Plan it yourself | “Save your trip and book on partner sites.” | **[Save trip]** | Trip hub, status `planned`, toast “Trip saved.” |
| Let Stelaris handle it | Olive-700 tile: “Our team plans, quotes and books it. You approve everything.” | [Let Stelaris handle it] | P1 |

- **Members** see a single button **[Send to my advisor]** → M1.

### F. Plans & membership

**P1 · Plans** `/plans`
- **Content:** three plan cards (Free · Member $59.99/mo · Premium $199.99/mo), with Member highlighted.
- **If paid plans are enabled:** [Choose Member] / [Choose Premium] → P2.
- **If disabled (S11, launch mode):** cards show the `OPENING SOON` stamp + **[Notify me]**, which shows a toast “We’ll let you know.” Free continues with **[Keep planning for free]**.

**P2 · Checkout (demo)** `/plans/checkout`
- **Content:**
  - banner “Demo checkout — no charge”;
  - plan summary, a monthly billing note and a mock card form styled like Stripe Elements;
  - cancellation text.
- **Buttons:**
  - **[Start membership]** → 1.2s → success sheet “Welcome to Stelaris Member” → the trip is sent → M1;
  - (Back).
- **Error state:** “Your card was declined.” (forced failure).

### G. Member & Premium

**M1 · Request status** `/trips/:id/status`, also a tab inside the Trip hub
- **Status timeline:** vertical, dashed route line, done steps filled in olive. The current step is highlighted, with “Last update 2h ago” and the advisor’s name and avatar.
- **Customer-facing labels:**

| Customer sees | Internal status |
|---|---|
| Request received | New |
| Planning your trip | Planning |
| Ready for your review | Proposal sent / Awaiting approval |
| Changes requested | Changes |
| Booking | Booking |
| Confirmed | Confirmed |
| Traveling | Traveling |
| Completed | Completed |

  *Final wording pending Paz’s vocabulary.*
- **Buttons:**
  - **[Review proposal]**, shown when the status is `ready_for_review` → M2;
  - [Message your advisor] → M3.

**M2 · Proposal review** `/trips/:id/proposal`
- **Content:**
  - header: “Your London proposal · from Laura”;
  - option groups (Flight · Hotel · Car · Bikes), each with its cards and Approve / Request changes;
  - a sticky footer counter: “2 approved · 1 change requested · 1 pending”.
- **Buttons:**
  - **[Send response]**, enabled when every option has a decision;
  - the result: status → `changes_requested` (if any) or `booking`, and a toast.
- **Demo:** **Advance status** → `confirmed`, which auto-adds the confirmation docs to Wallet (marked “Added by Stelaris”) and fires a `booking_confirmed` notification.

**M3 · Messages** `/trips/:id/messages`
- **Content:**
  - a simple thread with the advisor (text only, plus attachments shown as wallet chips);
  - an input + [Send];
  - an automatic reply after 2s, labeled “Automatic reply”, about what was written and never the same twice in a row. It promises nothing in a person’s name;
  - who has the conversation: the automatic assistant first, then the person when the member writes “agent” / “agente” (or asks to talk to someone) or presses [Talk to Laura]. A line in the thread says so, automatic replies stop, and (Use assistant) goes back. In the demo nobody is connected, and the screen says it.

**M4 · Your agent (Premium)** `/agent`
- **Content:**
  - agent card: photo, name, “Your Stelaris agent”, “Write any time, any day.” No hours and no reply time;
  - the thread (same as M3, but across all trips).
- **Buttons:** **[Send message]** · (Request a call), which shows a toast saying nobody calls in the demo.

### H. Trips

**T1 · Trips list** `/trips`
- **Chat with your trip team**, on top: one row per trip the team plans. A clay dot (here and on Trips in the navigation) means the member has a message to read or a proposal to answer. Reading or answering removes it.
- **Tabs:** Upcoming · Planning · Past.
- **Cards:** postcard, destination, dates, status stamp, advisory tag.
- **Buttons:** card → T2 · **[Plan a trip]**.
- **Empty states:**
  - Upcoming: “No upcoming trips.” [Plan a trip];
  - Past: “Your past trips will live here.”

**T2 · Trip hub** `/trips/:id`
- **Header tile:** photo, destination, dates, travelers, status stamp, advisory tag → AD1.
- **Tabs:** Itinerary · Timeline · Bookings · Documents · (Status, members only).
- **Overflow menu (⋯):** Edit dates · Edit travelers · Duplicate trip · Delete trip (confirm dialog, destructive).
- **Bookings tab:** the selected hotel and transport, with confirmation numbers in mono, plus “Book on partner sites” links for Free users.
- **Documents tab:** wallet docs linked to the trip, plus [Add document].

**TL · Timeline** `/trips/:id/timeline`
- **Content:**
  - horizontal day chips (“MAY 20”, “MAY 21”…);
  - a vertical hour list joined by the dashed route line: time (tabular), icon, title, place;
  - flight items show the flight code in mono;
  - a “Now” marker while traveling.
- **Buttons:** item → its detail sheet · (View full itinerary) → I1.
- **After an activity ends:** a small card asks “Would you recommend this activity?”: five stars, an optional comment, why we ask, and X to close it.

### I. Travel Wallet

**WL1 · Wallet** `/wallet`
- **Content:**
  - search field (“Search documents, numbers, trips”);
  - tabs: Documents · Bookings · IDs · Loyalty;
  - one folder per person: the member, each companion, and anyone else by name, with (+ Add) for that person;
  - rows showing the type icon in a tinted circle, title, holder, masked number in mono, expiry, and a trip chip if linked.
- **Warnings:**
  - expiring soon: a warning stamp on the row;
  - S8: a banner “Your passport expires Feb 2027 — less than 6 months after your trip. Some countries won’t let you in.”
- **Buttons:** **[Add document]** → WL2 · row → WL4.
- **Empty state:** “Keep your passport, visas and bookings here.” [Scan a document].

**WL2 · Add document** `/wallet/add`
- **Three options as tiles:**
  1. **Scan with camera:** on mobile, a file input with `capture="environment"`; on desktop, “Use your phone” + an upload fallback.
  2. **Upload a file:** PDF, JPG or PNG; drag & drop on desktop.
  3. **Add manually:** a form with whose it is, type, title, number and expiry.
- **After scan/upload:** a state of 1.5s with (Cancel) → WL3. Leaving cancels it, so coming back starts a new attempt.
- Only the demo samples come with details. A real file gets a type from its name; nothing reads the photo.
- **Errors:**
  - upload failed → “Upload failed.” [Try again];
  - file too large.

**WL3 · Review detected info** `/wallet/review`
- **Content:**
  - the thumbnail on the left;
  - detected fields on the right: type (with a confidence stamp `DETECTED`), name, number (masked, with a show toggle), issuing country, expiry, link to a trip (suggested);
  - every field is editable.
- **Unrecognized (S8):** “We couldn’t tell what this is. Choose the document type.” + type chips, and that it doesn’t learn from the choice.
- **Duplicate (S8):** “You already have a passport here.”, for the same person only. [Replace] · [Keep both].
- **Buttons:** **[Save to wallet]** → WL1 + toast · (Discard).

**WL4 · Document detail** `/wallet/:docId`
- **Content:** a large preview, the saved photo or PDF (hidden until asked for; kept only on the device), fields, a copy button next to numbers, and “Added by Stelaris” when it applies.
- **Buttons:** [Share] (mock) · [Edit] · (Delete) with a confirm dialog.
- **Boarding pass:** a full-screen view with a high-contrast toggle “Show at the gate”. On flight day, a phone notification that opens it, and a bar inside the app when notifications aren’t possible. The web can’t pin a notification.

### J. Notifications

**N1 · Notifications** `/notifications`
- **Tabs:** All · Trips · Alerts · Account.
- **Rows:** a monochrome icon in a tinted circle, title, body, relative time and an unread dot (clay).
- **Buttons:** row → its link · (Mark all as read).
- **Catalog:**

| Kind | Example | Link |
|---|---|---|
| checkin | “Check-in is open for AA123 to Santorini.” | Boarding pass / trip |
| trip_reminder | “Your Lisbon trip starts in 3 days.” | Trip hub |
| weather | “Rain expected Thursday afternoon in Kyoto.” | Itinerary day |
| doc_expiry | “Your passport expires in 5 months.” | WL4 |
| advisory | “Colombia advisory changed to Level 3.” | AD1 |
| proposal | “Laura sent your London proposal.” | M2 |
| booking_confirmed | “Your hotel in London is confirmed.” | Trip > Bookings |
| message | “New message from Laura.” | M3 |
| account | “Welcome to Stelaris.” | Profile |

- **Empty state:** “You’re all caught up.”

### K. Profile

**PR · Profile** `/profile`
- **Header tile:** avatar, name, email, plan stamp, stats (Trips · Countries · Activities).
- **List rows → subpages `/profile/:section`:**
  - Personal information (name, email, phone, airports);
  - Travel companions (list + add/edit/remove);
  - Plan & billing (current plan, [Change plan] → P1, demo invoices, [Cancel membership] with a confirm dialog);
  - Loyalty programs (airline/hotel program + number; the advisor uses them);
  - Preferences (interests, pace, notifications toggles per kind, units);
  - Security (change password, sign-out of other devices, mock);
  - Help & support (FAQ link, contact email, Terms, Privacy).
- **Button:** (Log out), with a confirm dialog → `/welcome`.

### L. Shared overlays & system

- **AD1 · Travel advisory sheet:**
  - shows the level stamp, country, a summary line and the date updated;
  - **[Read on travel.state.gov]** (external link);
  - always shows “Informational. Check official sources before you travel.”
- **Offline banner:** “You’re offline. Your trips and wallet are still available.”
- **Generic error:** “Something went wrong.” [Try again].
- **404:** “This page took a wrong turn.” [Go home].

---

## 8. Partner link builders (`src/lib/linkBuilders.ts`)

These are pure functions that take a trip and return URLs. Verify the formats before launch; they are only links in the prototype.

- `googleFlights(trip, homeAirport)` → `https://www.google.com/travel/flights?q=Flights%20to%20{DEST}%20from%20{ORIG}%20on%20{YYYY-MM-DD}%20through%20{YYYY-MM-DD}`
- `skyscanner(trip, homeAirport)` → `https://www.skyscanner.com/transport/flights/{orig}/{dest}/{yymmdd}/{yymmdd}/?adultsv2={n}`
- `expediaHotels(trip)` → `https://www.expedia.com/Hotel-Search?destination={city}&startDate={YYYY-MM-DD}&endDate={YYYY-MM-DD}&adults={n}`
- `googleHotels(trip)` → `https://www.google.com/travel/search?q=hotels%20in%20{city}`

---

## 9. Itinerary generator (mock)

A deterministic function `runItinerary(trip, activities)`:
1. Group the liked activities by area.
2. Spread the groups across days. Activities per day depend on pace (relaxed 2, balanced 3, packed 4) and stay within its hours when the days allow it.
3. Place them in morning, afternoon and evening slots, respecting opening hours.
4. Insert meals (“Lunch near {area}”) and “Free time”. Day 1 starts with arrival/check-in; the last day ends with check-out/departure.
5. Compute `travelFromPrev` from map coordinates (e.g. “8 min walk” or “15 min drive”).

It must return the same result for the same input, so reviews are consistent.

---

## 10. Quality checklist

- [ ] Every screen exists at 390px and ≥1024px, follows BRAND.md and uses tokens only.
- [ ] Every button in §7 does what the spec says; nothing is a dead end.
- [ ] Every scenario S1–S11 can be started from the Demo panel and completed.
- [ ] Empty, loading and error states exist for: home, trips, swipe, running, itinerary, wallet, notifications, checkout.
- [ ] The swipe works with touch, mouse drag, buttons and keyboard.
- [ ] The whole flow is keyboard-navigable; focus is visible; dialogs trap focus; sheets close on Esc.
- [ ] `prefers-reduced-motion` respected.
- [ ] No emoji, no multicolor icons, clay used at most once per view.
- [ ] `/dev/screens` shows every screen and state for the Tuesday review.

---

## 11. Open questions for Paz (bring to the Tuesday review)

1. Navigation simplification (§3): OK to merge Explore, Bookings, Support and Settings as proposed?
2. Trip status vocabulary and the member steps (§7 M1).
3. Should Free users see “Good areas to stay”, or only the partner links?
4. Bikes: which providers or examples to show?
5. Premium agent: hours, time zone, and whether calls are offered.
6. The required note when requesting changes: OK, or optional?
7. Which real (anonymized) trip to use as the London demo data?
