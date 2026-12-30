"use client";
// trips service (mock).
import type { ItineraryDay, OptionKind, Selection, Trip, TripStatus } from "@/lib/types";
import { destinationById } from "@/mocks/destinations";
import { activitiesFor } from "@/mocks/activities";
import { confirmationCode, confirmationDocsFor } from "@/mocks/documents";
import { genericProposalOptions, londonProposalOptions } from "@/mocks/options";
import { ADVISOR } from "@/mocks/people";
import { nightsBetween } from "@/lib/format";
import { makeNotifications, N } from "@/mocks/notifications";
import { runItinerary } from "@/lib/itinerary";
import { newId } from "@/lib/ids";
import { request, sessionUserId, ServiceError, write } from "./core";
import { withAdvisory } from "./advisories";

export type TripWithDestination = Trip & { destination: NonNullable<ReturnType<typeof destinationById>> };

const withDest = (t: Trip): TripWithDestination => ({ ...t, destination: withAdvisory(destinationById(t.destinationId)!) });

const NOT_FOUND = "We couldn't find that trip.";
export const PICKUP_ID = "pickup";

function mutate(id: string, patch: (t: Trip) => Partial<Trip>): true {
  return write((s) => ({ trips: s.trips.map((t) => (t.id === id ? { ...t, ...patch(t) } : t)) }));
}

function findTrip(trips: Trip[], id: string): Trip {
  const trip = trips.find((t) => t.id === id);
  if (!trip) throw new ServiceError("not_found", NOT_FOUND);
  return trip;
}

/** Upcoming · Planning · Past (T1). Drafts and member requests before "confirmed" are still being planned. */
export function tripBucket(t: Trip, today: string): "upcoming" | "planning" | "past" {
  if (t.status === "completed" || t.endDate < today) return "past";
  if (t.status === "planned" || t.status === "confirmed" || t.status === "traveling") return "upcoming";
  return "planning";
}

/** The pick-up selection shown on TR, if one exists. */
export const pickupOf = (t: Trip) => t.transport.find((x) => x.id === PICKUP_ID) ?? t.transport.find((x) => x.date && x.time && x.place);

export const tripsService = {
  list: () =>
    request((db) => {
      const uid = sessionUserId(db);
      return db.trips
        .filter((t) => t.ownerId === uid)
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
        .map(withDest);
    }),

  get: (id: string) =>
    request((db) => {
      const trip = db.trips.find((t) => t.id === id && t.ownerId === db.sessionUserId);
      if (!trip) throw new ServiceError("not_found", "We couldn't find that trip.");
      return withDest(trip);
    }),

  update: (id: string, patch: Partial<Trip>) =>
    request(() => write((s) => ({ trips: s.trips.map((t) => (t.id === id ? { ...t, ...patch } : t)) })), { network: true }),

  /** Swipe (SW): local and instant, so the deck never waits on the network. */
  swipe: (id: string, activityId: string, keep: boolean) =>
    request(
      () =>
        mutate(id, (t) => {
          const liked = t.likedActivityIds.filter((a) => a !== activityId);
          const skipped = t.skippedActivityIds.filter((a) => a !== activityId);
          return keep ? { likedActivityIds: [...liked, activityId], skippedActivityIds: skipped } : { likedActivityIds: liked, skippedActivityIds: [...skipped, activityId] };
        }),
      { latency: 0 },
    ),

  undoSwipe: (id: string, activityId: string) =>
    request(
      () =>
        mutate(id, (t) => ({
          likedActivityIds: t.likedActivityIds.filter((a) => a !== activityId),
          skippedActivityIds: t.skippedActivityIds.filter((a) => a !== activityId),
        })),
      { latency: 0 },
    ),

  resetSwipes: (id: string) => request(() => mutate(id, () => ({ likedActivityIds: [], skippedActivityIds: [] })), { latency: 0 }),

  /** G1 · Running: about 2.6 s, can be forced to fail (S9). Deterministic result (SPEC §9). */
  runItinerary: (id: string) =>
    request(
      (db) => {
        const trip = findTrip(db.trips, id);
        const itinerary = runItinerary(trip, activitiesFor(trip.destinationId), destinationById(trip.destinationId)!);
        mutate(id, (t) => ({ itinerary, itineraryBuild: (t.itineraryBuild ?? 0) + 1 }));
        return itinerary;
      },
      { network: true, latency: 2600 },
    ),

  /** Item edits in I1 (move, change time, remove, add). Local-first. */
  setItinerary: (id: string, itinerary: ItineraryDay[]) => request(() => mutate(id, () => ({ itinerary })), { latency: 0 }),

  /** Puts a whole earlier itinerary back (Undo after changing dates): an open planner has to reload it. */
  restoreItinerary: (id: string, itinerary: ItineraryDay[]) =>
    request(() => mutate(id, (t) => ({ itinerary, itineraryBuild: (t.itineraryBuild ?? 0) + 1 })), { latency: 0 }),

  /** Rating of a finished activity. Without stars it's a “no, thanks”: the question isn't asked again. */
  rate: (id: string, key: string, answer: { stars?: number; comment?: string }) =>
    request(() => mutate(id, (t) => ({ feedback: { ...t.feedback, [key]: { ...answer, at: new Date().toISOString() } } })), { latency: answer.stars ? 400 : 0 }),

  /** RV · Save trip (Free): status `planned`. */
  save: (id: string) =>
    request(
      () => mutate(id, (t) => ({ status: "planned", mode: "self", statusHistory: [...t.statusHistory, { status: "planned", at: new Date().toISOString() }] })),
      { network: true },
    ),

  /** Edit dates (T2 ⋯). A built itinerary is rebuilt for the new days. */
  changeDates: (id: string, startDate: string, endDate: string) =>
    request(
      (db) => {
        const trip = findTrip(db.trips, id);
        const next = { ...trip, startDate, endDate };
        const itinerary = trip.itinerary.length ? runItinerary(next, activitiesFor(trip.destinationId), destinationById(trip.destinationId)!) : [];
        return mutate(id, (t) => ({ startDate, endDate, itinerary, itineraryBuild: (t.itineraryBuild ?? 0) + 1 }));
      },
      { network: true },
    ),

  /** Duplicate trip (T2 ⋯): a new draft with the same choices. Returns the new id. */
  duplicate: (id: string) =>
    request(
      (db) => {
        const trip = findTrip(db.trips, id);
        const copyId = `${trip.destinationId}-${newId("t").slice(2)}`;
        const copy: Trip = {
          ...trip,
          id: copyId,
          status: "draft",
          mode: "self",
          statusHistory: [{ status: "draft", at: new Date().toISOString() }],
          proposal: undefined,
          messages: [],
          messagesReadAt: undefined,
          feedback: undefined,
          advisorName: undefined,
          hotel: undefined,
          transport: trip.transport.filter((x) => !x.confirmation),
          itinerary: trip.itinerary.map((d, di) => ({ ...d, items: d.items.map((it, ii) => ({ ...it, id: `${copyId}-d${di + 1}-${ii}` })) })),
        };
        write((s) => ({ trips: [...s.trips, copy] }));
        return copyId;
      },
      { network: true },
    ),

  /** Pick-up tile (TR): one transport selection with date, time and place. */
  setPickup: (id: string, pickup: Required<Pick<Selection, "date" | "time" | "place">>) =>
    request(
      () =>
        mutate(id, (t) => {
          const existing = pickupOf(t);
          if (existing) return { transport: t.transport.map((x) => (x.id === existing.id ? { ...x, ...pickup } : x)) };
          return { transport: [...t.transport, { id: PICKUP_ID, kind: "transfer", title: "Airport pick-up", ...pickup }] };
        }),
      { latency: 400 },
    ),

  remove: (id: string) =>
    request(() => write((s) => ({ trips: s.trips.filter((t) => t.id !== id), docs: s.docs.map((d) => (d.tripId === id ? { ...d, tripId: undefined } : d)) })), {
      network: true,
    }),
};

// ---- Member status (PROTOTYPE_SPEC §7-G M1). Customer-facing labels; final wording pending Paz. ----

export const MEMBER_STEPS: { status: TripStatus; label: string; internal: string }[] = [
  { status: "request_received", label: "Request received", internal: "New" },
  { status: "planning", label: "Planning your trip", internal: "Planning" },
  { status: "ready_for_review", label: "Ready for your review", internal: "Proposal sent / Awaiting approval" },
  { status: "changes_requested", label: "Changes requested", internal: "Changes" },
  { status: "booking", label: "Booking", internal: "Booking" },
  { status: "confirmed", label: "Confirmed", internal: "Confirmed" },
  { status: "traveling", label: "Traveling", internal: "Traveling" },
  { status: "completed", label: "Completed", internal: "Completed" },
];

const NEXT_STATUS: Partial<Record<TripStatus, TripStatus>> = {
  request_received: "planning",
  planning: "ready_for_review",
  ready_for_review: "booking",
  changes_requested: "booking",
  booking: "confirmed",
  confirmed: "traveling",
  traveling: "completed",
};

/** The member trip the Demo panel's "Advance member status" acts on, if any. */
export function findAdvanceableTrip(trips: Trip[], userId: string | null): Trip | undefined {
  return trips.find((t) => t.ownerId === userId && t.mode === "team" && NEXT_STATUS[t.status]);
}

export const KIND_LABEL: Record<OptionKind, string> = { flight: "Flight", hotel: "Hotel", car: "Car", transfer: "Transfer", bikes: "Bikes" };

/** Demo-only: moves the member trip one step forward, with the side effects the team would cause (Phase 4 brief). */
export function demoAdvanceMemberStatus(): { from: TripStatus; to: TripStatus; city: string } | null {
  let result: { from: TripStatus; to: TripStatus; city: string } | null = null;
  write((s) => {
    const trip = findAdvanceableTrip(s.trips, s.sessionUserId);
    if (!trip) return {};
    const to = NEXT_STATUS[trip.status]!;
    const dest = destinationById(trip.destinationId);
    const city = dest?.city ?? "your";
    const now = new Date();
    const at = now.toISOString();
    const advisor = trip.advisorName ?? ADVISOR.name;
    const owner = s.users.find((u) => u.id === trip.ownerId);
    const holder = owner ? `${owner.firstName} ${owner.lastName}` : "";
    result = { from: trip.status, to, city };
    let docs = s.docs;
    let notifications = s.notifications;
    const patch: Partial<Trip> = {};
    const say = (body: string, attachmentDocIds?: string[]) => {
      patch.messages = [...(patch.messages ?? trip.messages), { id: newId("m"), from: "advisor", author: advisor, body, at, tripId: trip.id, ...(attachmentDocIds ? { attachmentDocIds } : {}) }];
    };
    const notify = (seed: Parameters<typeof makeNotifications>[2][number]) => {
      notifications = [...makeNotifications(trip.ownerId, now, [seed]).map((n) => ({ ...n, id: `${n.id}-${now.getTime()}` })), ...notifications];
    };

    if (to === "ready_for_review") {
      // The team sends a proposal: London is Paz's case; other cities get a flight + hotel pair.
      const options =
        trip.proposal?.options ??
        (trip.destinationId === "london" ? londonProposalOptions() : genericProposalOptions(city, dest?.airportCode ?? "", nightsBetween(trip.startDate, trip.endDate)));
      patch.proposal = { sentAt: at, advisorName: advisor, options };
      say("Your proposal is ready. Approve what you like and tell me what to change.");
      notify(N.proposal(advisor, city, `/trips/${trip.id}/proposal`, 0));
    }
    if (trip.status === "changes_requested" && to === "booking" && trip.proposal) {
      // The advisor resolves the requested changes, then books.
      const changed = trip.proposal.options.filter((o) => o.state === "changes_requested");
      patch.proposal = {
        ...trip.proposal,
        options: trip.proposal.options.map((o) => (o.state === "changes_requested" ? { ...o, state: "approved" as const, note: undefined } : o)),
      };
      const what = changed.map((o) => KIND_LABEL[o.kind].toLowerCase()).join(" and ") || "options";
      say(`Done: I updated the ${what} as you asked. Booking everything now.`);
    }
    if (to === "confirmed") {
      const approved = (patch.proposal ?? trip.proposal)?.options.filter((o) => o.state === "approved") ?? [];
      // Confirmations are auto-filed in the Wallet, marked "Added by Stelaris" (§7-G M2).
      const filed = confirmationDocsFor(at, trip.id, trip.ownerId, holder, approved);
      docs = [...docs.filter((d) => !filed.some((f) => f.id === d.id)), ...filed];
      const hotel = approved.find((o) => o.kind === "hotel");
      if (hotel) patch.hotel = { id: hotel.id, kind: "hotel", title: hotel.title, subtitle: hotel.subtitle, url: hotel.url, partner: "Stelaris", confirmation: confirmationCode(`${trip.id}-${hotel.id}`) };
      patch.transport = [
        ...trip.transport.filter((x) => x.id === PICKUP_ID),
        ...approved
          .filter((o) => o.kind !== "hotel")
          .map((o): Selection => ({ id: o.id, kind: o.kind, title: o.title, subtitle: o.subtitle, partner: "Stelaris", confirmation: confirmationCode(`${trip.id}-${o.id}`) })),
      ];
      say("Everything is booked. Your confirmations are in your Wallet.", filed.map((d) => d.id));
      notify(N.bookingConfirmed("trip", city, `/trips/${trip.id}?tab=bookings`, 0));
    }
    return {
      docs,
      notifications,
      trips: s.trips.map((t) => (t.id === trip.id ? { ...t, ...patch, status: to, statusHistory: [...t.statusHistory, { status: to, at }] } : t)),
    };
  });
  return result;
}
