"use client";
// Demo panel actions for Phase 5 (PROTOTYPE_SPEC §5): jump through the traveling trip (S6) and simulate an
// advisory level change (S7). They write the mock db like a backend event would.
import type { AdvisoryLevel, WalletDoc } from "@/lib/types";
import { formatDate, localToday } from "@/lib/format";
import { DESTINATIONS, destinationById } from "@/mocks/destinations";
import { makeNotifications, N } from "@/mocks/notifications";
import { AIRPORTS } from "@/mocks/airports";
import { useDb } from "@/store/db";
import { setDemo, useDemo } from "@/store/demo";
import { write } from "./core";

/** The signed-in traveler's trip that is `traveling` (S6), if any. */
export function findTravelingTrip(trips = useDb.getState().trips, uid = useDb.getState().sessionUserId) {
  return trips.find((t) => t.ownerId === uid && t.status === "traveling" && t.itinerary.length > 1);
}

export type TripJump = "day2" | "departure";

/**
 * S6: Day 2 = May 21 · 11:40 AM (the scenario's start). Departure day = the last day · 8:30 AM: check-in for the
 * flight home is open, so the airline's boarding pass lands in the Wallet with a `checkin` notification [A].
 */
export function demoJumpTripDay(which: TripJump): string | null {
  const trip = findTravelingTrip();
  if (!trip) return null;
  if (which === "day2") {
    setDemo({ today: trip.itinerary[1].date, time: "11:40" });
    return `Day 2 · ${formatDate(trip.itinerary[1].date)}, 11:40 AM`;
  }
  const last = trip.itinerary[trip.itinerary.length - 1];
  setDemo({ today: last.date, time: "08:30" });
  const flight = last.items.find((i) => i.kind === "flight" && i.code);
  if (flight?.code) {
    const db = useDb.getState();
    const me = db.users.find((u) => u.id === db.sessionUserId);
    const home = AIRPORTS.find((a) => a.code === me?.homeAirports[0]) ?? AIRPORTS[0];
    const dest = destinationById(trip.destinationId);
    const docId = `doc-bp-${flight.code.toLowerCase()}`;
    const has = db.docs.some((d) => d.id === docId);
    const template = db.docs.find((d) => d.type === "boarding_pass" && d.tripId === trip.id);
    const now = new Date();
    const pass: WalletDoc = {
      id: docId,
      ownerId: trip.ownerId,
      type: "boarding_pass",
      title: `Boarding pass · ${flight.code}`,
      holder: template?.holder ?? `${me?.firstName ?? ""} ${me?.lastName ?? ""}`.trim(),
      number: "R8D4QW",
      issuedBy: template?.issuedBy ?? "American Airlines",
      tripId: trip.id,
      addedBy: "user",
      addedAt: now.toISOString(),
      meta: { Flight: flight.code, From: dest?.airportCode ?? "", To: home.code, Date: formatDate(last.date), Boarding: "2:50 PM", Gate: "A3", Seat: "14C", Group: "4" },
    };
    const alreadyNotified = db.notifications.some((n) => n.kind === "checkin" && n.title.includes(flight.code!));
    write((s) => ({
      docs: has ? s.docs : [pass, ...s.docs],
      notifications: alreadyNotified
        ? s.notifications
        : [
            ...makeNotifications(trip.ownerId, now, [N.checkin(flight.code!, home.city, `/wallet/${docId}?gate=1`, 0)]).map((n) => ({ ...n, id: `${n.id}-${now.getTime()}` })),
            ...s.notifications,
          ],
    }));
  }
  return `Departure day · ${formatDate(last.date)}, 8:30 AM`;
}

/**
 * S7: Colombia moves between Level 3 and Level 2 [A]. Tags, the W1 tile and AD1 update; an `advisory`
 * notification links to AD1 on the Cartagena trip when there is one.
 */
export function demoAdvisoryChange(countryCode = "CO"): { country: string; level: AdvisoryLevel } {
  const db = useDb.getState();
  const dest = DESTINATIONS.find((d) => d.countryCode === countryCode)!;
  const current = db.advisoryOverrides?.[countryCode]?.level ?? dest.advisoryLevel;
  const level: AdvisoryLevel = current >= 3 ? 2 : 3;
  const trip = db.trips.find((t) => t.ownerId === db.sessionUserId && destinationById(t.destinationId)?.countryCode === countryCode);
  const link = trip ? `/trips/${trip.id}?advisory=${dest.id}` : `/notifications?advisory=${dest.id}`;
  const now = new Date();
  const updated = useDemo.getState().today ?? localToday();
  write((s) => ({
    advisoryOverrides: { ...(s.advisoryOverrides ?? {}), [countryCode]: { level, updated } },
    notifications: s.sessionUserId
      ? [...makeNotifications(s.sessionUserId, now, [N.advisory(dest.country, level, link, 0)]).map((n) => ({ ...n, id: `${n.id}-${now.getTime()}` })), ...s.notifications]
      : s.notifications,
  }));
  return { country: dest.country, level };
}
