// Scenarios S1–S11 (PROTOTYPE_SPEC §5): each is a starting state + starting route of the same app.
import type { DbState } from "./db";
import type { DemoState } from "./demo";
import type { Plan, User } from "@/lib/types";
import { ACCOUNTS, ADVISOR, AGENT, ALEX, GONZALO } from "@/mocks/people";
import { gonzaloDocs, santoriniDocs } from "@/mocks/documents";
import { lisbonPastTrip, londonDraftTrip, londonMemberTrip, santoriniTrip } from "@/mocks/trips";
import { makeNotifications, N } from "@/mocks/notifications";
import { STRESS_USER, stressDocs, stressNotifications, stressTrips } from "@/mocks/stress";

export type ScenarioId = "S1" | "S2" | "S3" | "S4" | "S5" | "S6" | "S7" | "S8" | "S9" | "S10" | "S11" | "QA";

export type Scenario = {
  id: ScenarioId;
  title: string;
  who: string;
  demonstrates: string;
  start: string;
  build: (now: Date) => { db: Omit<DbState, "rev">; demo: Partial<DemoState> };
};

const BASE_DEMO: Partial<DemoState> = { paidPlansEnabled: true, offline: false, failNext: false, today: null, time: null, weekend: false };

const gonzalo = (plan: Plan = "free"): User => ({ ...GONZALO, plan });

function db(partial: Partial<Omit<DbState, "rev">>): Omit<DbState, "rev"> {
  return {
    seeded: true,
    sessionUserId: null,
    onboardingPending: false,
    users: [gonzalo(), ALEX],
    accounts: ACCOUNTS,
    trips: [],
    docs: [],
    notifications: [],
    agentThread: [],
    advisoryOverrides: {},
    wizard: null,
    ...partial,
  };
}

const iso = (now: Date) => now.toISOString();

/** Gonzalo's everyday world: Santorini planned, a past Lisbon trip, his wallet. */
function gonzaloWorld(now: Date, plan: Plan = "free") {
  const santorini = santoriniTrip(now);
  return {
    users: [gonzalo(plan), ALEX],
    trips: [santorini, lisbonPastTrip(now)],
    docs: [...gonzaloDocs(iso(now)), ...santoriniDocs(iso(now), santorini.id)],
    notifications: makeNotifications(GONZALO.id, now, [
      N.docExpiry("USA Visa", "on Jun 10, 2027", "/wallet/doc-visa", 60 * 8),
      N.weather("Santorini", "the week of your trip", "/trips/santorini-2027/itinerary", 60 * 26),
      N.welcome(),
    ]),
  };
}

export const SCENARIOS: Scenario[] = [
  {
    id: "S1",
    title: "First trip (Free, self-service)",
    who: "New visitor, no account",
    demonstrates: "Sign up → onboarding → empty home → wizard → swipe → itinerary → hotels → transport → Save trip → trip hub → passport scan",
    start: "/welcome",
    build: () => ({ db: db({}), demo: BASE_DEMO }),
  },
  {
    id: "S2",
    title: "Returning traveler (Free)",
    who: "Gonzalo, Santorini May 20 – 27 planned",
    demonstrates: "Sign in → populated home → trip hub → itinerary list and map → edit an item → wallet",
    start: "/sign-in",
    build: (now) => ({ db: db({ ...gonzaloWorld(now) }), demo: BASE_DEMO }),
  },
  {
    id: "S3",
    title: "Upgrade to Member",
    who: "Gonzalo (Free), London draft",
    demonstrates: "Let Rovai handle it → plans → demo checkout → request received → advisor message",
    start: "/trips/london-2027/review",
    build: (now) => {
      const w = gonzaloWorld(now);
      return { db: db({ ...w, sessionUserId: GONZALO.id, trips: [londonDraftTrip(now), ...w.trips] }), demo: BASE_DEMO };
    },
  },
  {
    id: "S4",
    title: "Member proposal review",
    who: "Member, London: flight + hotel + car + bikes, ready for review",
    demonstrates: "Proposal ready → approve flight and hotel, request changes on the car → advance → booking → confirmed → docs filed in Wallet",
    start: "/notifications",
    build: (now) => {
      const w = gonzaloWorld(now, "member");
      const london = londonMemberTrip(now);
      return {
        db: db({
          ...w,
          sessionUserId: GONZALO.id,
          trips: [london, ...w.trips],
          notifications: [
            ...makeNotifications(GONZALO.id, now, [
              N.proposal(ADVISOR.name, "London", `/trips/${london.id}/proposal`, 120),
              N.message(ADVISOR.name, `/trips/${london.id}/messages`, 118),
            ]),
            ...w.notifications,
          ],
        }),
        demo: BASE_DEMO,
      };
    },
  },
  {
    id: "S5",
    title: "Premium agent",
    who: "Gonzalo on Premium",
    demonstrates: "Agent tile on home → message the agent → weekday vs. weekend",
    start: "/",
    build: (now) => ({
      db: db({
        ...gonzaloWorld(now, "premium"),
        sessionUserId: GONZALO.id,
        agentThread: [
          { id: "a1", from: "agent", author: AGENT.name, body: "Hi Gonzalo, I'm Ana, your Rovai agent. Message me about any trip, any time. I reply within business hours.", at: new Date(now.getTime() - 3 * 86_400_000).toISOString() },
        ],
      }),
      demo: BASE_DEMO,
    }),
  },
  {
    id: "S6",
    title: "On the trip",
    who: "Santorini, day 2, traveling",
    demonstrates: "Home switches to Today → next item → check-in banner → weather → boarding pass in one tap",
    start: "/",
    build: (now) => {
      const w = gonzaloWorld(now);
      const santorini = santoriniTrip(now, "traveling");
      return {
        db: db({
          ...w,
          sessionUserId: GONZALO.id,
          trips: [santorini, w.trips[1]],
          notifications: makeNotifications(GONZALO.id, now, [
            N.weather("Santorini", "tomorrow afternoon", `/trips/${santorini.id}/itinerary`, 45),
            N.tripReminder("Santorini", 0, `/trips/${santorini.id}`, 60 * 30),
            N.welcome(),
          ]).map((n) => (n.kind === "trip_reminder" ? { ...n, title: "Your Santorini trip has started", body: "Day 2 is in your timeline." } : n)),
        }),
        demo: { ...BASE_DEMO, today: "2027-05-21", time: "11:40" },
      };
    },
  },
  {
    id: "S7",
    title: "Travel advisory",
    who: "Free, planning a trip to Cartagena (Level 3)",
    demonstrates: "Advisory notice in the wizard → trip tag → advisory sheet with official link → level-change notification",
    start: "/trips/new/destination",
    build: (now) => ({ db: db({ ...gonzaloWorld(now), sessionUserId: GONZALO.id }), demo: BASE_DEMO }),
  },
  {
    id: "S8",
    title: "Wallet edge cases",
    who: "Free, Santorini trip, passport expiring Oct 2027",
    demonstrates: "Passport expiry warning · unrecognized document · upload fails → retry · duplicate detected",
    start: "/wallet",
    build: (now) => {
      const w = gonzaloWorld(now);
      return {
        db: db({
          ...w,
          sessionUserId: GONZALO.id,
          docs: [...gonzaloDocs(iso(now), { passportExpires: "2027-10-15" }), ...santoriniDocs(iso(now), "santorini-2027")],
          notifications: makeNotifications(GONZALO.id, now, [
            N.docExpiry("passport", "in Oct 2027", "/wallet/doc-passport", 60 * 3),
            N.welcome(),
          ]),
        }),
        demo: BASE_DEMO,
      };
    },
  },
  {
    id: "S9",
    title: "Empty, loading and error states",
    who: "Fresh account",
    demonstrates: "No trips · no notifications · no activities left · itinerary run fails → retry · offline banner",
    start: "/",
    build: () => ({ db: db({ sessionUserId: ALEX.id }), demo: BASE_DEMO }),
  },
  {
    id: "S10",
    title: "Account access",
    who: "Existing account, signed out",
    demonstrates: "Wrong password · forgot password → email sent · social buttons (mock)",
    start: "/sign-in",
    build: (now) => ({ db: db({ ...gonzaloWorld(now) }), demo: BASE_DEMO }),
  },
  {
    id: "S11",
    title: "Launch mode: paid plans off",
    who: "Free",
    demonstrates: "Memberships shown as Opening soon + Notify me",
    start: "/plans",
    build: (now) => ({ db: db({ ...gonzaloWorld(now), sessionUserId: GONZALO.id }), demo: { ...BASE_DEMO, paidPlansEnabled: false } }),
  },
  {
    // Review tooling, not a spec scenario (Phase 6 break-ui): every list and label at its worst.
    id: "QA",
    title: "Stress data (review only)",
    who: "Very long name, 8 trips, 50 documents, 24 alerts",
    demonstrates: "30-night trip with 40 activities · a trip with 0 · long titles everywhere",
    start: "/",
    build: (now) => ({
      db: db({
        users: [STRESS_USER, ALEX],
        accounts: [...ACCOUNTS, { userId: STRESS_USER.id, email: STRESS_USER.email, password: ACCOUNTS[0].password }],
        sessionUserId: STRESS_USER.id,
        trips: stressTrips(),
        docs: stressDocs(iso(now)),
        notifications: stressNotifications(now),
      }),
      demo: BASE_DEMO,
    }),
  },
];

export const scenarioById = (id: ScenarioId) => SCENARIOS.find((s) => s.id === id)!;

/** What a first visit (no saved demo) starts with: Gonzalo signed in, as in S2. */
export function defaultWorld(now: Date) {
  return { db: db({ ...gonzaloWorld(now), sessionUserId: GONZALO.id }), demo: BASE_DEMO };
}
