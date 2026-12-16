// Mock weather for the traveling views (S6, PROTOTYPE_SPEC §7-B “weather chip”). Deterministic per destination and
// date so reviews always match; °F for U.S. travelers, °C on request. No forecast API in the prototype.
import { Cloud, CloudRain, CloudSun, Sun, Wind, type LucideIcon } from "lucide-react";

export type Sky = "sunny" | "partly" | "cloudy" | "rain" | "windy";

export type Weather = { sky: Sky; label: string; highF: number; lowF: number; /** e.g. "Rain after 2 PM" */ note?: string };

const BASE_F: Record<string, number> = { santorini: 76, london: 66, lisbon: 75, kyoto: 79, "mexico-city": 77, cartagena: 89 };
const LABEL: Record<Sky, string> = { sunny: "Sunny", partly: "Partly cloudy", cloudy: "Cloudy", rain: "Rain", windy: "Windy" };
export const SKY_ICON: Record<Sky, LucideIcon> = { sunny: Sun, partly: CloudSun, cloudy: Cloud, rain: CloudRain, windy: Wind };

/** Days with a fixed story: Santorini's day 3 (May 22, 2027) matches the seeded “Rain expected tomorrow afternoon”. */
const FIXED: Record<string, Partial<Weather> & { sky: Sky }> = {
  "santorini:2027-05-21": { sky: "sunny" },
  "santorini:2027-05-22": { sky: "rain", note: "Rain after 2 PM" },
  "santorini:2027-05-27": { sky: "windy", note: "Windy at the airport" },
};

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
}

export function weatherFor(destinationId: string, date: string): Weather {
  const h = hash(`${destinationId}:${date}`);
  const fixed = FIXED[`${destinationId}:${date}`];
  const skies: Sky[] = ["sunny", "sunny", "partly", "partly", "cloudy", "windy"];
  const sky = fixed?.sky ?? skies[h % skies.length];
  const base = BASE_F[destinationId] ?? 72;
  const highF = base + ((h >> 3) % 7) - 3 - (sky === "rain" ? 5 : 0);
  return { sky, label: LABEL[sky], highF, lowF: highF - 9 - ((h >> 5) % 4), note: fixed?.note };
}

export function formatTemp(f: number, units: "imperial" | "metric" = "imperial"): string {
  return units === "metric" ? `${Math.round(((f - 32) * 5) / 9)}°C` : `${f}°F`;
}
