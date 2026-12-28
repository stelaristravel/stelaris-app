// Customer-facing labels shared by several screens (BRAND §10: sentence case, plain words).
import type { Companion, Interest, Trip } from "./types";
import { agesSummary } from "./ages";

export const INTERESTS: { value: Interest; label: string }[] = [
  { value: "food", label: "Food" },
  { value: "culture", label: "Culture" },
  { value: "nature", label: "Nature" },
  { value: "history", label: "History" },
  { value: "art", label: "Art" },
  { value: "beaches", label: "Beaches" },
  { value: "wellness", label: "Wellness" },
  { value: "adventure", label: "Adventure" },
  { value: "nightlife", label: "Nightlife" },
  { value: "shopping", label: "Shopping" },
];

export const interestLabel = (i: Interest) => INTERESTS.find((x) => x.value === i)?.label ?? i;

export const RELATIONS: { value: Companion["relation"]; label: string }[] = [
  { value: "partner", label: "Partner" },
  { value: "child", label: "Child" },
  { value: "family", label: "Family" },
  { value: "friend", label: "Friend" },
  { value: "colleague", label: "Colleague" },
];

export const relationLabel = (r: Companion["relation"]) => RELATIONS.find((x) => x.value === r)?.label ?? r;

/** Hours a day for each pace live in lib/pace.ts. */
export const PACES: { value: Trip["preferences"]["pace"]; label: string }[] = [
  { value: "relaxed", label: "Relaxed" },
  { value: "balanced", label: "Balanced" },
  { value: "packed", label: "Packed" },
];

export const BUDGETS: { value: Trip["preferences"]["budget"]; label: string }[] = [
  { value: "$", label: "$" },
  { value: "$$", label: "$$" },
  { value: "$$$", label: "$$$" },
];

export const TRAVEL_STYLES = [
  { value: "solo", label: "Solo" },
  { value: "partner", label: "Partner" },
  { value: "family", label: "Family" },
  { value: "friends", label: "Friends" },
] as const;

export function travelersLabel(t: { adults: number; children: number; childAges?: (number | null)[] }): string {
  const parts = [`${t.adults} ${t.adults === 1 ? "adult" : "adults"}`];
  if (t.children > 0) {
    const ages = agesSummary(t.childAges, t.children);
    parts.push(`${t.children} ${t.children === 1 ? "child" : "children"}${ages ? ` (${ages})` : ""}`);
  }
  return parts.join(" · ");
}
