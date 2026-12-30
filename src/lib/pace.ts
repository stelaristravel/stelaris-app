// Pace in hours of activities a day: under 4, 5 to 7, or 8 and more. A pace is a RANGE; its slider point is only
// where the range starts.
import type { Pace } from "./types";

export type { Pace };

/** `from` is the slider point; `from`–`to` is what the pace means. "Packed" has no upper limit: `to` is where the slider ends. */
export const PACE_HOURS: Record<Pace, { from: number; to: number }> = {
  relaxed: { from: 3, to: 4 },
  balanced: { from: 5, to: 7 },
  packed: { from: 8, to: 10 },
};
export const PACE_ORDER: Pace[] = ["relaxed", "balanced", "packed"];
export const PACE_MIN = PACE_HOURS.relaxed.from;
export const PACE_MAX = PACE_HOURS.packed.to;

/** The most we plan in one day. Relaxed is less than 4 hours, so 4 is already too many. */
export const paceMaxMinutes = (p: Pace) => PACE_HOURS[p].to * 60 - (p === "relaxed" ? 1 : 0);

const HOURS: Record<Pace, { long: string; short: string }> = {
  relaxed: { long: "Less than 4 hours", short: "<4 h" },
  balanced: { long: "5–7 hours", short: "5–7 h" },
  packed: { long: "8 hours or more", short: "8+ h" },
};
/** “5–7 hours” */
export const paceHours = (p: Pace) => HOURS[p].long;
/** “5–7 h” */
export const paceHoursShort = (p: Pace) => HOURS[p].short;

/** The pace whose point is closest to an hour on the slider (ties go to the calmer one). */
export function nearestPace(hour: number): Pace {
  return PACE_ORDER.reduce((best, p) => (Math.abs(PACE_HOURS[p].from - hour) < Math.abs(PACE_HOURS[best].from - hour) ? p : best));
}

export function stepPace(p: Pace, by: 1 | -1): Pace {
  const i = PACE_ORDER.indexOf(p) + by;
  return PACE_ORDER[Math.min(PACE_ORDER.length - 1, Math.max(0, i))];
}
