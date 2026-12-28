// Pace in hours of activities a day (Paz, Dec 2026). A pace is a RANGE; its slider point is only where the range starts.
import type { Trip } from "./types";

export type Pace = Trip["preferences"]["pace"];

/** `from` is the slider point; `from`–`to` is what the pace means. */
export const PACE_HOURS: Record<Pace, { from: number; to: number }> = {
  relaxed: { from: 3, to: 4 },
  balanced: { from: 5, to: 6 },
  packed: { from: 8, to: 10 },
};
export const PACE_ORDER: Pace[] = ["relaxed", "balanced", "packed"];
export const PACE_MIN = PACE_HOURS.relaxed.from;
export const PACE_MAX = PACE_HOURS.packed.to;

/** “5–6 hours” */
export const paceHours = (p: Pace) => `${PACE_HOURS[p].from}–${PACE_HOURS[p].to} hours`;

/** The pace whose point is closest to an hour on the slider (ties go to the calmer one). */
export function nearestPace(hour: number): Pace {
  return PACE_ORDER.reduce((best, p) => (Math.abs(PACE_HOURS[p].from - hour) < Math.abs(PACE_HOURS[best].from - hour) ? p : best));
}

export function stepPace(p: Pace, by: 1 | -1): Pace {
  const i = PACE_ORDER.indexOf(p) + by;
  return PACE_ORDER[Math.min(PACE_ORDER.length - 1, Math.max(0, i))];
}
