import type { Message, Trip, TripStatus } from "@/lib/types";
import { runItinerary } from "@/lib/itinerary";
import { activitiesFor } from "./activities";
import { destinationById } from "./destinations";
import { ADVISOR, GONZALO } from "./people";
import { londonProposalOptions, SANTORINI_HOTEL, SANTORINI_TRANSPORT } from "./options";

const ago = (now: Date, minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();

function withItinerary(trip: Trip): Trip {
  const dest = destinationById(trip.destinationId)!;
  return { ...trip, itinerary: runItinerary(trip, activitiesFor(trip.destinationId), dest) };
}

const history = (now: Date, steps: TripStatus[]) =>
  steps.map((status, i) => ({ status, at: ago(now, (steps.length - i) * 60 * 26) }));

/** Gonzalo's Santorini trip, May 20 – 27, 2027 (Paz's mockups). */
export function santoriniTrip(now: Date, status: TripStatus = "planned"): Trip {
  return withItinerary({
    id: "santorini-2027",
    ownerId: GONZALO.id,
    destinationId: "santorini",
    startDate: "2027-05-20",
    endDate: "2027-05-27",
    travelers: { adults: 2, children: 0, companionIds: ["c-valeria"] },
    preferences: { interests: ["food", "nature", "history"], pace: "balanced", budget: "$$" },
    likedActivityIds: [
      "santorini-oia-sunset", "santorini-caldera-sail", "santorini-wine-tasting", "santorini-akrotiri",
      "santorini-red-beach", "santorini-fira-skala", "santorini-pyrgos-village", "santorini-dinner-ammoudi",
      "santorini-cooking-class", "santorini-prehistoric-museum",
    ],
    skippedActivityIds: ["santorini-perissa", "santorini-hot-springs"],
    itinerary: [],
    hotel: SANTORINI_HOTEL,
    transport: SANTORINI_TRANSPORT,
    mode: "self",
    status,
    statusHistory: history(now, status === "traveling" ? ["draft", "planned", "traveling"] : ["draft", "planned"]),
    messages: [],
  });
}

/** S3: a London draft that Gonzalo hands to Stelaris. */
export function londonDraftTrip(now: Date): Trip {
  return withItinerary({
    id: "london-2027",
    ownerId: GONZALO.id,
    destinationId: "london",
    startDate: "2027-06-10",
    endDate: "2027-06-17",
    travelers: { adults: 2, children: 1, companionIds: ["c-valeria", "c-tomas"], childAges: [9] },
    preferences: { interests: ["history", "art", "food"], pace: "balanced", budget: "$$" },
    likedActivityIds: [
      "london-british-museum", "london-borough-market", "london-tate-modern", "london-westminster",
      "london-hyde-park", "london-greenwich", "london-west-end-show", "london-afternoon-tea",
    ],
    skippedActivityIds: ["london-pub-evening"],
    itinerary: [],
    transport: [],
    mode: "self",
    status: "draft",
    statusHistory: history(now, ["draft"]),
    messages: [],
  });
}

/** S4: Paz's London member case, proposal ready for review. */
export function londonMemberTrip(now: Date): Trip {
  const base = londonDraftTrip(now);
  const messages: Message[] = [
    { id: "m1", from: "advisor", author: ADVISOR.name, body: "Hi Gonzalo, I'm Laura. I'll plan your London trip. Anything I should know before I start?", at: ago(now, 60 * 50), tripId: base.id },
    { id: "m2", from: "user", author: GONZALO.firstName, body: "Tomás is 9, so we'd like a hotel with a family room. A car for one day trip out of the city, and bikes for the park.", at: ago(now, 60 * 49), tripId: base.id },
    { id: "m3", from: "advisor", author: ADVISOR.name, body: "Got it. Your proposal is ready: one flight, two hotel options, a car and bikes. Approve what you like and tell me what to change.", at: ago(now, 120), tripId: base.id },
  ];
  return {
    ...base,
    mode: "team",
    status: "ready_for_review",
    statusHistory: history(now, ["draft", "request_received", "planning", "ready_for_review"]),
    advisorName: ADVISOR.name,
    proposal: { sentAt: ago(now, 120), advisorName: ADVISOR.name, options: londonProposalOptions() },
    messages,
  };
}

/** A past trip, so the Past tab and profile stats have content (S2). */
export function lisbonPastTrip(now: Date): Trip {
  return withItinerary({
    id: "lisbon-2026",
    ownerId: GONZALO.id,
    destinationId: "lisbon",
    startDate: "2026-04-08",
    endDate: "2026-04-13",
    travelers: { adults: 2, children: 0, companionIds: ["c-valeria"] },
    preferences: { interests: ["food", "culture"], pace: "relaxed", budget: "$$" },
    likedActivityIds: ["lisbon-tram-28", "lisbon-belem", "lisbon-fado", "lisbon-miradouro", "lisbon-time-out-market"],
    skippedActivityIds: ["lisbon-lx-factory"],
    itinerary: [],
    transport: [],
    mode: "self",
    status: "completed",
    statusHistory: history(now, ["draft", "planned", "traveling", "completed"]),
    messages: [],
  });
}
