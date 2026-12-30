"use client";
// Pace slider (W4, Profile › Preferences): further right = more hours of activities a day. It stops at three
// points (3, 5 and 8 h); the lighter band after the thumb shows how far that pace's range goes.
import { useId, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { PACES } from "@/lib/labels";
import { nearestPace, PACE_HOURS, PACE_MAX, PACE_MIN, PACE_ORDER, paceHours, stepPace, type Pace } from "@/lib/pace";

const THUMB = 24;
/** Center of the native thumb for an hour, so marks and band line up with it. */
const at = (hour: number) => {
  const f = (hour - PACE_MIN) / (PACE_MAX - PACE_MIN);
  return `calc(${THUMB / 2}px + (100% - ${THUMB}px) * ${f.toFixed(4)})`;
};
const labelOf = (p: Pace) => PACES.find((x) => x.value === p)!.label;

export function PaceSlider({ value, onChange, label = "Pace" }: { value: Pace; onChange: (p: Pace) => void; label?: string }) {
  const id = useId();
  const range = PACE_HOURS[value];
  const pick = (p: Pace) => p !== value && onChange(p);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const next =
      e.key === "ArrowRight" || e.key === "ArrowUp" ? stepPace(value, 1)
      : e.key === "ArrowLeft" || e.key === "ArrowDown" ? stepPace(value, -1)
      : e.key === "Home" ? PACE_ORDER[0]
      : e.key === "End" ? PACE_ORDER[PACE_ORDER.length - 1]
      : null;
    if (!next) return;
    e.preventDefault();
    pick(next);
  };

  return (
    <div>
      <p className="mb-1 text-base text-ink" aria-live="polite">
        <span className="font-semibold">{labelOf(value)}</span> · <span className="tabular">{paceHours(value)}</span> a day
      </p>
      <div className="relative h-11">
        <span aria-hidden className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-sunken ring-1 ring-line" />
        <span aria-hidden className="absolute top-1/2 left-0 h-1.5 -translate-y-1/2 rounded-full bg-olive-600" style={{ width: at(range.from) }} />
        <span aria-hidden className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-r-full bg-olive-300" style={{ left: at(range.from), width: `calc((100% - ${THUMB}px) * ${((range.to - range.from) / (PACE_MAX - PACE_MIN)).toFixed(4)})` }} />
        {PACE_ORDER.map((p) => (
          <span key={p} aria-hidden className="absolute top-1/2 size-2.5 -translate-1/2 rounded-full border border-olive-600 bg-surface" style={{ left: at(PACE_HOURS[p].from) }} />
        ))}
        <input
          id={id}
          type="range"
          min={PACE_MIN}
          max={PACE_MAX}
          step={1}
          value={range.from}
          aria-label={label}
          aria-valuetext={`${labelOf(value)}, ${PACE_HOURS[value].from} to ${PACE_HOURS[value].to} hours of activities a day`}
          onChange={(e) => pick(nearestPace(Number(e.target.value)))}
          onKeyDown={onKeyDown}
          className="pace-range absolute inset-0 size-full"
        />
      </div>
      <div className="relative h-10">
        {PACE_ORDER.map((p, i) => (
          <button
            key={p}
            type="button"
            tabIndex={-1}
            aria-hidden
            onClick={() => pick(p)}
            className={cn("absolute top-0 text-sm leading-tight whitespace-nowrap transition-colors duration-fast", i === 0 ? "text-left" : "-translate-x-1/2 text-center", p === value ? "font-semibold text-olive-700" : "text-ink-3 hover:text-ink-2")}
            style={{ left: i === 0 ? 0 : at(PACE_HOURS[p].from) }}
          >
            {labelOf(p)}
            <span className="block text-xs font-normal tabular">{PACE_HOURS[p].from} h</span>
          </button>
        ))}
      </div>
    </div>
  );
}
