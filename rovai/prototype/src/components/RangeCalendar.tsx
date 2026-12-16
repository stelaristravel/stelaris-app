"use client";
// Range calendar (W2, T2 › Edit dates): 1 month on mobile, 2 on desktop (PROTOTYPE_SPEC §7-C).
// Keyboard: arrows move by day/week, Home/End to week edges, PageUp/PageDown by month, Enter/Space picks.
// Days before `min` are disabled. First pick = start, second = end (a pick before the start restarts).
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { addDays, parseDate, toISODate } from "@/lib/format";
import { IconButton } from "./Button";

const monthTitle = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" });
const dayLabel = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" });
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const monthStart = (iso: string) => `${iso.slice(0, 7)}-01`;
function addMonths(iso: string, n: number): string {
  const d = parseDate(monthStart(iso));
  d.setUTCMonth(d.getUTCMonth() + n);
  return toISODate(d);
}
function monthDays(first: string): (string | null)[] {
  const d = parseDate(first);
  const lead = d.getUTCDay();
  const next = parseDate(addMonths(first, 1));
  const count = Math.round((next.getTime() - d.getTime()) / 86_400_000);
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let i = 0; i < count; i++) cells.push(addDays(first, i));
  return cells;
}

export function RangeCalendar({
  start,
  end,
  min,
  onChange,
  className,
}: {
  start?: string;
  end?: string;
  min: string;
  onChange: (start: string | undefined, end: string | undefined) => void;
  className?: string;
}) {
  const [view, setView] = useState(() => monthStart(start ?? min));
  const [focused, setFocused] = useState(() => start ?? min);
  const [hover, setHover] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // Move DOM focus with the roving date, only after keyboard navigation.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    root.current?.querySelector<HTMLButtonElement>(`[data-date="${focused}"]`)?.focus();
  }, [focused, view]);

  const pick = (iso: string) => {
    if (iso < min) return;
    if (!start || end || iso < start) onChange(iso, undefined);
    else if (iso === start) onChange(iso, undefined);
    else onChange(start, iso);
    setFocused(iso);
  };

  const moveTo = (iso: string) => {
    const target = iso < min ? min : iso;
    moved.current = true;
    setFocused(target);
    const m = monthStart(target);
    // keep the target visible (in the first or, on desktop, the second month)
    if (m < view) setView(m);
    else if (m > addMonths(view, 1)) setView(addMonths(m, -1));
    else if (m === addMonths(view, 1) && window.matchMedia("(max-width: 1023px)").matches) setView(m);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, iso: string) => {
    const d = parseDate(iso).getUTCDay();
    const map: Record<string, () => string> = {
      ArrowLeft: () => addDays(iso, -1),
      ArrowRight: () => addDays(iso, 1),
      ArrowUp: () => addDays(iso, -7),
      ArrowDown: () => addDays(iso, 7),
      Home: () => addDays(iso, -d),
      End: () => addDays(iso, 6 - d),
      PageUp: () => addMonths(iso, -1).slice(0, 8) + iso.slice(8),
      PageDown: () => addMonths(iso, 1).slice(0, 8) + iso.slice(8),
    };
    if (map[e.key]) {
      e.preventDefault();
      const next = map[e.key]();
      moveTo(Number.isNaN(parseDate(next).getTime()) ? addDays(iso, e.key === "PageUp" ? -28 : 28) : next);
    }
  };

  const rangeEnd = end ?? (start && hover && hover > start ? hover : undefined);
  const canPrev = view > monthStart(min);

  return (
    <div ref={root} className={cn("relative", className)}>
      <div className="absolute top-0 right-0 left-0 flex justify-between">
        <IconButton label="Previous month" disabled={!canPrev} onClick={() => setView(addMonths(view, -1))}>
          <ChevronLeft className="size-5" strokeWidth={1.5} />
        </IconButton>
        <IconButton label="Next month" onClick={() => setView(addMonths(view, 1))}>
          <ChevronRight className="size-5" strokeWidth={1.5} />
        </IconButton>
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {[view, addMonths(view, 1)].map((m, mi) => (
          <div key={m} className={cn(mi === 1 && "hidden lg:block")}>
            <h3 className="flex h-11 items-center justify-center font-sans text-base font-semibold tracking-normal lg:h-10" aria-live="polite">
              {monthTitle.format(parseDate(m))}
            </h3>
            <div role="grid" aria-label={monthTitle.format(parseDate(m))} className="mt-2">
              <div role="row" className="grid grid-cols-7">
                {WEEKDAYS.map((w) => (
                  <span key={w} role="columnheader" className="flex h-8 items-center justify-center text-xs text-ink-3">{w}</span>
                ))}
              </div>
              {Array.from({ length: Math.ceil(monthDays(m).length / 7) }, (_, r) => (
                <div role="row" key={r} className="grid grid-cols-7">
                  {monthDays(m)
                    .slice(r * 7, r * 7 + 7)
                    .map((iso, c) => {
                      if (!iso) return <span key={`e${c}`} role="gridcell" />;
                      const disabled = iso < min;
                      const isStart = iso === start;
                      const isEnd = iso === end;
                      const inRange = !!start && !!rangeEnd && iso > start && iso < rangeEnd;
                      const edge = isStart || isEnd;
                      return (
                        <span
                          key={iso}
                          role="gridcell"
                          aria-selected={edge || inRange}
                          className={cn(
                            "relative flex h-11 items-center justify-center",
                            inRange && "bg-olive-50",
                            isStart && rangeEnd && "bg-gradient-to-r from-transparent from-50% to-olive-50 to-50%",
                            (isEnd || (iso === rangeEnd && !end)) && start && iso !== start && "bg-gradient-to-l from-transparent from-50% to-olive-50 to-50%",
                          )}
                        >
                          <button
                            type="button"
                            data-date={iso}
                            disabled={disabled}
                            tabIndex={iso === focused ? 0 : -1}
                            aria-label={`${dayLabel.format(parseDate(iso))}${isStart ? ", start date" : ""}${isEnd ? ", end date" : ""}`}
                            aria-pressed={edge}
                            onClick={() => pick(iso)}
                            onKeyDown={(e) => onKeyDown(e, iso)}
                            onMouseEnter={() => setHover(iso)}
                            onMouseLeave={() => setHover(null)}
                            className={cn(
                              "relative z-[1] flex size-10 items-center justify-center rounded-full text-sm tabular transition-colors duration-fast",
                              disabled && "text-ink-3/50 line-through decoration-ink-3/40",
                              !disabled && !edge && "text-ink hover:bg-sunken",
                              edge && "bg-olive-600 font-semibold text-white",
                            )}
                          >
                            {Number(iso.slice(8))}
                          </button>
                        </span>
                      );
                    })}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
