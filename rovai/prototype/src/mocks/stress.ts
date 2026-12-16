// Worst-case data for the Phase 6 break-ui pass (review only, not a spec scenario):
// long names, a 30-night trip with 40 liked activities, a trip with 0, 50 documents, a long notification list.
import type { Activity, AppNotification, Trip, User, WalletDoc, WalletDocType } from "@/lib/types";
import { runItinerary } from "@/lib/itinerary";
import { activitiesFor } from "./activities";
import { destinationById } from "./destinations";
import { GONZALO } from "./people";
import { makeNotifications, N } from "./notifications";

export const STRESS_USER: User = {
  ...GONZALO,
  id: "u-stress",
  firstName: "Maximiliano Alejandro",
  lastName: "Fernández-Castellanos de la Torre",
  email: "maximiliano.fernandez-castellanos.delatorre@example.com",
  companions: [
    { id: "c-s1", name: "Valentina Guadalupe Fernández-Castellanos", relation: "partner", birthYear: 1988 },
    { id: "c-s2", name: "Bartolomé Ignacio Fernández-Castellanos", relation: "child", birthYear: 2014 },
    { id: "c-s3", name: "Catalina Sofía Fernández-Castellanos", relation: "child", birthYear: 2017 },
    { id: "c-s4", name: "Leopoldo Augusto de la Torre Villanueva", relation: "friend", birthYear: 1959 },
  ],
};

const LONG_TITLE = "Sunset catamaran sail around the caldera with swimming stops, hot springs and a full Greek dinner on board";

/** 40 Santorini activities: the 12 real ones plus variants, one with a very long title. */
function fortyActivities(): Activity[] {
  const base = activitiesFor("santorini");
  return Array.from({ length: 40 }, (_, i) => {
    const a = base[i % base.length];
    if (i < base.length) return a;
    return { ...a, id: `${a.id}-v${i}`, title: i === base.length ? LONG_TITLE : `${a.title} · option ${Math.floor(i / base.length) + 1}` };
  });
}

function trip(partial: Partial<Trip> & Pick<Trip, "id" | "destinationId" | "startDate" | "endDate">): Trip {
  return {
    ownerId: STRESS_USER.id,
    travelers: { adults: 2, children: 0, companionIds: [] },
    preferences: { interests: ["food", "nature", "history", "culture", "art"], pace: "packed", budget: "$$$" },
    likedActivityIds: [],
    skippedActivityIds: [],
    itinerary: [],
    transport: [],
    mode: "self",
    status: "planned",
    statusHistory: [{ status: "draft", at: "2026-11-01T12:00:00.000Z" }, { status: "planned", at: "2026-11-02T12:00:00.000Z" }],
    messages: [],
    ...partial,
  };
}

export function stressTrips(): Trip[] {
  const acts = fortyActivities();
  const long = trip({
    id: "stress-30-nights",
    destinationId: "santorini",
    startDate: "2027-06-01",
    endDate: "2027-07-01",
    travelers: { adults: 3, children: 2, companionIds: ["c-s1", "c-s2", "c-s3", "c-s4"] },
    likedActivityIds: acts.map((a) => a.id),
  });
  long.itinerary = runItinerary(long, acts, destinationById("santorini")!);
  const empty = trip({ id: "stress-0-activities", destinationId: "kyoto", startDate: "2027-09-03", endDate: "2027-09-10", status: "draft", statusHistory: [{ status: "draft", at: "2026-11-05T12:00:00.000Z" }] });
  const more = (["london", "lisbon", "mexico-city", "cartagena", "kyoto", "london"] as const).map((d, i) =>
    trip({ id: `stress-extra-${i}`, destinationId: d, startDate: `2027-${String(i + 2).padStart(2, "0")}-04`, endDate: `2027-${String(i + 2).padStart(2, "0")}-09` }),
  );
  return [long, empty, ...more];
}

const TYPES: WalletDocType[] = ["passport", "visa", "id", "boarding_pass", "booking", "insurance", "vaccine", "loyalty", "other"];

export function stressDocs(addedAt: string): WalletDoc[] {
  const holder = `${STRESS_USER.firstName} ${STRESS_USER.lastName}`;
  return Array.from({ length: 50 }, (_, i) => {
    const type = TYPES[i % TYPES.length];
    const expires = new Date(Date.UTC(2027, i % 12, 1 + (i % 27))).toISOString().slice(0, 10);
    return {
      id: `doc-stress-${i}`,
      ownerId: STRESS_USER.id,
      type,
      title: i === 3 ? "Travel medical insurance · comprehensive family cover including adventure sports" : `${type.replace("_", " ").replace(/^./, (c) => c.toUpperCase())} ${i + 1}`,
      holder,
      number: `•••• ${String(1000 + i * 37).slice(-4)}`,
      numberFull: `X${String(9000000 + i * 1337)}`,
      issuedBy: i % 2 ? "United States of America" : "Argentina",
      expiresAt: type === "boarding_pass" || type === "booking" ? undefined : expires,
      addedBy: i % 5 === 0 ? "rovai" : "user",
      addedAt,
    } as WalletDoc;
  });
}

export function stressNotifications(now: Date): AppNotification[] {
  const seeds = Array.from({ length: 24 }, (_, i) => {
    const pick = i % 4;
    const minutes = 20 + i * 60 * 7;
    if (pick === 0) return N.docExpiry("travel medical insurance with comprehensive family cover", "on Jun 10, 2027", "/wallet", minutes);
    if (pick === 1) return N.weather("Santorini", "the week of your trip", "/trips/stress-30-nights/itinerary", minutes);
    if (pick === 2) return N.tripReminder("Santorini", 30 - i, "/trips/stress-30-nights", minutes);
    return N.advisory("Colombia", 3, "/notifications?advisory=cartagena", minutes);
  });
  return makeNotifications(STRESS_USER.id, now, seeds);
}
