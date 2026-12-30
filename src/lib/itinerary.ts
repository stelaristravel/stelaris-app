// runItinerary — deterministic mock generator (PROTOTYPE_SPEC §9).
// Same trip + same activities => same itinerary, so Tuesday reviews are consistent.
import type { Activity, Destination, ItineraryDay, ItineraryItem, Trip } from "./types";
import { eachDay, hhmmOf, minutesOf } from "./format";
import { paceMaxMinutes } from "./pace";

const PER_DAY = { relaxed: 2, balanced: 3, packed: 4 } as const;

/** Slot start times by how many activities fit in a full day. */
const SLOTS: Record<number, string[]> = {
  1: ["10:00"],
  2: ["10:00", "15:00"],
  3: ["09:30", "14:30", "18:30"],
  4: ["09:00", "11:30", "15:00", "19:00"],
};

const CITY_SPAN_KM = 12; // the 0–1 city map is roughly 12 km across

export function travelBetween(a: [number, number], b: [number, number]): string {
  const km = Math.hypot(a[0] - b[0], a[1] - b[1]) * CITY_SPAN_KM;
  if (km < 1.3) return `${Math.max(3, Math.round((km / 4.8) * 60))} min walk`;
  return `${Math.round((km / 28) * 60) + 5} min drive`;
}

/** 1. Group liked activities by area; groups ordered by size, then name (stable). */
function groupByArea(activities: Activity[]): Activity[][] {
  const map = new Map<string, Activity[]>();
  for (const a of activities) {
    const list = map.get(a.area) ?? [];
    list.push(a);
    map.set(a.area, list);
  }
  return [...map.entries()]
    .sort((x, y) => y[1].length - x[1].length || x[0].localeCompare(y[0]))
    .map(([, list]) => list.sort((x, y) => x.id.localeCompare(y.id)));
}

/** 3. Place a day's activities in slots, respecting opening hours. */
function placeInSlots(acts: Activity[], slots: string[]): { act: Activity; time: string }[] {
  const pending = [...acts].sort(
    (x, y) => minutesOf(x.opens ?? "00:00") - minutesOf(y.opens ?? "00:00") || x.id.localeCompare(y.id),
  );
  const placed: { act: Activity; time: string }[] = [];
  let cursor = 0; // earliest free minute
  for (const slot of slots) {
    if (pending.length === 0) break;
    const slotMin = Math.max(minutesOf(slot), cursor);
    // first activity that is open at this slot and finishes before closing
    let idx = pending.findIndex((a) => {
      const opens = minutesOf(a.opens ?? "00:00");
      const closes = minutesOf(a.closes ?? "23:59");
      return opens <= slotMin && slotMin + a.durationMin <= closes;
    });
    if (idx === -1) idx = 0; // nothing fits exactly: take the earliest and move it to its opening time
    const act = pending.splice(idx, 1)[0];
    const start = Math.max(slotMin, minutesOf(act.opens ?? "00:00"));
    placed.push({ act, time: hhmmOf(Math.round(start / 15) * 15) });
    cursor = start + act.durationMin + 30;
  }
  return placed.sort((x, y) => minutesOf(x.time) - minutesOf(y.time));
}

export function runItinerary(trip: Trip, activities: Activity[], destination: Destination): ItineraryDay[] {
  const dates = eachDay(trip.startDate, trip.endDate);
  const perDay = PER_DAY[trip.preferences.pace];
  const liked = activities.filter((a) => trip.likedActivityIds.includes(a.id));

  // Capacity per day: arrival day and departure day are shorter.
  const capacity = dates.map((_, i) => {
    if (dates.length === 1) return Math.max(1, perDay - 2);
    if (i === 0) return Math.max(1, perDay - 1);
    if (i === dates.length - 1) return Math.max(0, perDay - 2);
    return perDay;
  });

  // 2. Spread area groups across days: each group goes to the day with the most room left, staying inside the
  // pace's hours. When no day has the hours left, the activity still goes in: a kept activity is never dropped
  // for the pace, only when every day is full.
  const buckets: Activity[][] = dates.map(() => []);
  const maxMinutes = paceMaxMinutes(trip.preferences.pace);
  const minutesIn = (i: number) => buckets[i].reduce((sum, a) => sum + a.durationMin, 0);
  const room = (i: number) => capacity[i] - buckets[i].length;
  const hasHours = (i: number, a: Activity) => buckets[i].length === 0 || minutesIn(i) + a.durationMin <= maxMinutes;
  const roomiest = (days: number[]) => days.reduce((best, i) => (best === -1 || room(i) > room(best) ? i : best), -1);
  for (const group of groupByArea(liked)) {
    let day = -1;
    for (const act of group) {
      if (day === -1 || room(day) <= 0 || !hasHours(day, act)) {
        const open = dates.map((_, i) => i).filter((i) => room(i) > 0);
        const withHours = open.filter((i) => hasHours(i, act));
        day = roomiest(withHours.length ? withHours : open);
      }
      if (day === -1) break; // trip is full; the rest stay in "Add activity"
      buckets[day].push(act);
    }
  }

  const days: ItineraryDay[] = dates.map((date, i) => {
    const isFirst = i === 0;
    const isLast = i === dates.length - 1 && dates.length > 1;
    const slotsAll = SLOTS[perDay];
    // arrival day starts in the afternoon; departure day uses the morning only
    const slots = isFirst ? slotsAll.slice(-capacity[i]) : isLast ? slotsAll.slice(0, capacity[i]) : slotsAll;
    const placed = placeInSlots(buckets[i], slots);
    const items: ItineraryItem[] = [];
    const id = (n: number) => `${trip.id}-d${i + 1}-${n}`;
    let n = 0;

    if (isFirst) {
      items.push({ id: id(n++), time: "10:45", kind: "flight", title: `Arrival in ${destination.city} (${destination.airportCode})`, code: "AA123" });
      items.push({ id: id(n++), time: "12:00", kind: "transfer", title: "Transfer to your hotel", area: destination.areas[0]?.name });
      items.push({ id: id(n++), time: "13:00", kind: "checkin", title: "Check-in", area: destination.areas[0]?.name });
    }

    let lunchAdded = false;
    let dinnerNeeded = true;
    placed.forEach(({ act, time }) => {
      const mins = minutesOf(time);
      // 4. Lunch between the morning and afternoon blocks
      if (!lunchAdded && !isFirst && mins >= 13 * 60) {
        const prev = placed.filter((p) => minutesOf(p.time) < 13 * 60).pop();
        items.push({ id: id(n++), time: "13:00", kind: "meal", title: `Lunch near ${(prev?.act ?? act).area}`, area: (prev?.act ?? act).area });
        lunchAdded = true;
      }
      if (mins >= 19 * 60) dinnerNeeded = false;
      items.push({ id: id(n++), time, kind: "activity", title: act.title, area: act.area, activityId: act.id });
    });

    if (!isLast) {
      if (!lunchAdded && !isFirst && placed.length > 0) {
        items.push({ id: id(n++), time: "13:00", kind: "meal", title: `Lunch near ${placed[0].act.area}`, area: placed[0].act.area });
      }
      // Free time on relaxed days, or on any day with room to spare
      if (trip.preferences.pace === "relaxed" || placed.length < capacity[i]) {
        items.push({ id: id(n++), time: "17:00", kind: "free", title: "Free time" });
      }
      if (dinnerNeeded) {
        const area = placed[placed.length - 1]?.act.area ?? destination.areas[0]?.name;
        items.push({ id: id(n++), time: "20:30", kind: "meal", title: `Dinner near ${area}`, area });
      }
    } else {
      items.push({ id: id(n++), time: "11:00", kind: "checkin", title: "Check-out", area: destination.areas[0]?.name });
      items.push({ id: id(n++), time: "15:30", kind: "flight", title: `Departure from ${destination.city} (${destination.airportCode})`, code: "AA124" });
    }

    items.sort((x, y) => minutesOf(x.time) - minutesOf(y.time) || x.id.localeCompare(y.id));

    // 5. Travel time between consecutive activities, from map coordinates
    let prevCoords: [number, number] | undefined;
    for (const item of items) {
      const act = item.activityId ? activities.find((a) => a.id === item.activityId) : undefined;
      if (act) {
        if (prevCoords) item.travelFromPrev = travelBetween(prevCoords, act.coords);
        prevCoords = act.coords;
      }
    }
    return { date, items };
  });

  return days;
}

/** After an edit (I1: move, change time, remove, add): sort each day by time and redo the travel times. */
export function relinkDays(days: ItineraryDay[], activities: Activity[]): ItineraryDay[] {
  const byId = new Map(activities.map((a) => [a.id, a]));
  return days.map((day) => {
    const items = [...day.items].sort((x, y) => minutesOf(x.time) - minutesOf(y.time) || x.id.localeCompare(y.id));
    let prev: [number, number] | undefined;
    return {
      date: day.date,
      items: items.map((item) => {
        const act = item.activityId ? byId.get(item.activityId) : undefined;
        if (!act) return item;
        const next = { ...item, travelFromPrev: prev ? travelBetween(prev, act.coords) : undefined };
        prev = act.coords;
        return next;
      }),
    };
  });
}
