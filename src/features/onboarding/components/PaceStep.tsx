"use client";
// A4 · Onboarding, step 1: how many hours of activities a day.
import type { Pace } from "@/lib/types";
import { cn } from "@/lib/cn";
import { PACES } from "@/lib/labels";
import { paceHours } from "@/lib/pace";

const HINT: Record<Pace, string> = {
  relaxed: "One or two plans, and time to rest.",
  balanced: "A full day, with breaks.",
  packed: "See as much as you can.",
};

export function PaceStep({ value, onChange }: { value: Pace | undefined; onChange: (pace: Pace) => void }) {
  return (
    <fieldset className="space-y-2.5">
      <legend className="sr-only">Hours of activities a day</legend>
      {PACES.map((p) => {
        const on = value === p.value;
        return (
          <label
            key={p.value}
            className={cn(
              "flex min-h-[76px] cursor-pointer items-center gap-4 rounded-md border px-4 py-3 transition-[background-color,border-color,scale] duration-fast ease-soft active:scale-[.99]",
              "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-olive-500",
              on ? "border-olive-600 bg-olive-50" : "border-line bg-surface hover:border-line-strong",
            )}
          >
            <input type="radio" name="pace" value={p.value} checked={on} onChange={() => onChange(p.value)} className="sr-only" />
            <span className="min-w-0 flex-1">
              <span className={cn("block text-base font-semibold", on ? "text-olive-700" : "text-ink")}>{p.label}</span>
              <span className="block text-sm text-ink-3">{HINT[p.value]}</span>
            </span>
            <span className={cn("shrink-0 text-sm font-medium tabular", on ? "text-olive-700" : "text-ink-2")}>{paceHours(p.value)}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
