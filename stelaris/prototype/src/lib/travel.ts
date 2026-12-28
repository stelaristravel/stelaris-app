// “Today” on a trip (S6, PROTOTYPE_SPEC §7-B Traveling): where the traveler is in the day and whether a flight's
// check-in is open (≤ 24 h before it). Pure: the demo clock comes in as arguments.
import type { ItineraryItem, Trip, WalletDoc } from "./types";
import { daysBetween, minutesOf } from "./format";

/** An item stays “Now” for this long after it starts, unless the next one starts first. */
const NOW_WINDOW_MIN = 180;
const CHECKIN_WINDOW_MIN = 24 * 60;

export type TodayContext = {
  dayIndex: number;
  dayCount: number;
  date: string;
  items: ItineraryItem[];
  current?: ItineraryItem;
  next?: ItineraryItem;
  /** minutes until `next` starts */
  nextIn?: number;
};

export function isTraveling(trip: Pick<Trip, "startDate" | "endDate" | "status">, today: string): boolean {
  return trip.status !== "draft" && trip.status !== "completed" && today >= trip.startDate && today <= trip.endDate;
}

export function todayOnTrip(trip: Pick<Trip, "itinerary" | "startDate" | "endDate">, date: string, time: string): TodayContext | null {
  const dayIndex = trip.itinerary.findIndex((d) => d.date === date);
  if (dayIndex < 0) return null;
  const items = trip.itinerary[dayIndex].items;
  const now = minutesOf(time);
  const started = items.filter((i) => minutesOf(i.time) <= now);
  const next = items.find((i) => minutesOf(i.time) > now);
  const last = started.at(-1);
  const current = last && now - minutesOf(last.time) <= NOW_WINDOW_MIN ? last : undefined;
  return {
    dayIndex,
    dayCount: Math.max(trip.itinerary.length, daysBetween(trip.startDate, trip.endDate) + 1),
    date,
    items,
    current,
    next,
    nextIn: next ? minutesOf(next.time) - now : undefined,
  };
}

export type CheckIn = { code: string; toCity: string; date: string; time: string; minutesAway: number; docId?: string };

/**
 * The first flight within 24 h whose check-in is open. Arrival items (day 1) fly to the destination,
 * departure items (last day) fly home. The boarding pass is the wallet doc whose meta.Flight matches.
 */
export function openCheckIn(
  trip: Pick<Trip, "itinerary">,
  destinationCity: string,
  homeCity: string,
  date: string,
  time: string,
  docs: WalletDoc[] = [],
): CheckIn | null {
  const nowAbs = daysBetween("2000-01-01", date) * 1440 + minutesOf(time);
  for (const day of trip.itinerary) {
    for (const item of day.items) {
      if (item.kind !== "flight" || !item.code) continue;
      const away = daysBetween("2000-01-01", day.date) * 1440 + minutesOf(item.time) - nowAbs;
      if (away <= 0 || away > CHECKIN_WINDOW_MIN) continue;
      const toCity = item.title.startsWith("Departure") ? homeCity : destinationCity;
      const doc = docs.find((d) => d.type === "boarding_pass" && d.meta?.Flight === item.code);
      return { code: item.code, toCity, date: day.date, time: item.time, minutesAway: away, docId: doc?.id };
    }
  }
  return null;
}

/** The flight leaving today that has its boarding pass in the wallet, until it departs. */
export function flightToday(trips: Pick<Trip, "itinerary" | "status">[], docs: WalletDoc[], today: string, now: string): { code: string; time: string; doc: WalletDoc } | null {
  for (const trip of trips) {
    if (trip.status === "draft" || trip.status === "completed") continue;
    for (const item of trip.itinerary.find((d) => d.date === today)?.items ?? []) {
      if (item.kind !== "flight" || !item.code || minutesOf(item.time) <= minutesOf(now)) continue;
      const doc = docs.find((d) => d.type === "boarding_pass" && d.meta?.Flight === item.code);
      if (doc) return { code: item.code, time: item.time, doc };
    }
  }
  return null;
}

/** “in 40 min”, “in 2 h 5 min”, “in 7 h” */
export function inMinutes(min: number): string {
  if (min < 60) return `in ${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m && h < 3 ? `in ${h} h ${m} min` : `in ${h} h`;
}
