"use client";
// Small hooks shared by screens.
import { useParams, useSearchParams } from "next/navigation";
import { useDemo } from "@/store/demo";
import { localToday } from "@/lib/format";

/**
 * Review state forced from /dev/screens (`?state=loading`, `?state=empty`, …).
 * Screens honor the states listed for them in the registry; real data is used otherwise.
 */
export function useReviewState(): string | null {
  return useSearchParams().get("state");
}

/** "Today" for the demo: the Demo panel's date (S6) or the real one. Client only. */
export function useToday(): string {
  const override = useDemo((s) => s.today);
  return override ?? localToday();
}

export function useRouteId(name = "id"): string {
  const params = useParams<Record<string, string>>();
  return decodeURIComponent(params[name] ?? "");
}

/** Time-aware greeting (H1): no emoji (BRAND §10). */
export function greeting(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/** "Now" for the demo: the Demo panel's time (S6) or the real one, as "HH:MM". Client only. */
export function useNowTime(): string {
  const override = useDemo((s) => s.time);
  if (override) return override;
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
