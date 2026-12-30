// “Would you recommend this activity?”: which activity just ended and still has no answer.
import type { Activity, ItineraryDay, ItineraryItem, Trip } from "./types";
import { daysBetween, minutesOf } from "./format";

const absolute = (date: string, time: string) => daysBetween("2000-01-01", date) * 1440 + minutesOf(time);

export function hasEnded(day: Pick<ItineraryDay, "date">, item: ItineraryItem, activity: Pick<Activity, "durationMin"> | undefined, today: string, now: string): boolean {
  return absolute(day.date, item.time) + (activity?.durationMin ?? 60) <= absolute(today, now);
}

/** Ratings are kept by activity, so they survive a re-run. */
export const feedbackKey = (item: ItineraryItem) => item.activityId ?? item.id;

/** The traveler is (or was) really on this trip, so “ended” means they went. */
export const canRate = (t: Pick<Trip, "status">) => t.status === "traveling" || t.status === "completed";

/** The last activity that ended, within 24 h, unless it was rated or closed. Never an older one: one question at a time. */
export function activityToRate(
  trip: Pick<Trip, "itinerary" | "status" | "feedback">,
  activities: Map<string, Activity>,
  today: string,
  now: string,
): { item: ItineraryItem; day: ItineraryDay } | null {
  if (!canRate(trip)) return null;
  const clock = absolute(today, now);
  let found: { item: ItineraryItem; day: ItineraryDay; end: number } | null = null;
  for (const day of trip.itinerary)
    for (const item of day.items) {
      if (item.kind !== "activity") continue;
      const end = absolute(day.date, item.time) + ((item.activityId && activities.get(item.activityId)?.durationMin) || 60);
      if (end <= clock && clock - end <= 1440 && (!found || end > found.end)) found = { item, day, end };
    }
  return found && !trip.feedback?.[feedbackKey(found.item)] ? { item: found.item, day: found.day } : null;
}

/** Every attraction still ahead, day by day (I1 map › Total trip). Before the trip that's all of them. */
export function remainingStops(days: ItineraryDay[], activities: Map<string, Activity>, today: string, now: string): { item: ItineraryItem; dayIndex: number }[] {
  return days.flatMap((day, dayIndex) =>
    day.items
      .filter((i) => i.activityId && activities.has(i.activityId) && !hasEnded(day, i, activities.get(i.activityId), today, now))
      .map((item) => ({ item, dayIndex })),
  );
}
