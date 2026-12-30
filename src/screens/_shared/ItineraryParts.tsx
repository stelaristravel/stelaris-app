"use client";
// Pieces shared by the itinerary (I1), the timeline (TL) and the trip hub (T2).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BedDouble, CarFront, Clock, Coffee, MapPin, Plane, Utensils } from "lucide-react";
import type { Activity, ItineraryDay, ItineraryItem, ItineraryItemKind } from "@/lib/types";
import { cn } from "@/lib/cn";
import { canRate, hasEnded } from "@/lib/feedback";
import { formatStampDay, formatTime, formatWeekday, minutesOf } from "@/lib/format";
import { interestLabel } from "@/lib/labels";
import { catalogService } from "@/services/catalog";
import { useQuery } from "@/services/useQuery";
import { Sheet } from "@/components/Overlay";
import { Stamp } from "@/components/Stamp";
import { RouteLine } from "@/components/Layout";
import type { TripWithDestination } from "@/services/trips";
import { placeFor } from "@/lib/directions";
import { GetThere } from "./GetThere";
import { useNowTime, useToday } from "./hooks";
import { RateActivity } from "./RateActivity";

const KIND_ICON: Record<ItineraryItemKind, typeof MapPin> = {
  activity: MapPin,
  meal: Utensils,
  transfer: CarFront,
  checkin: BedDouble,
  flight: Plane,
  free: Coffee,
};

export function ItemIcon({ kind, className }: { kind: ItineraryItemKind; className?: string }) {
  const Icon = KIND_ICON[kind];
  return (
    <span aria-hidden className={cn("flex size-9 shrink-0 items-center justify-center rounded-full bg-olive-50 text-olive-600", className)}>
      <Icon className="size-[18px]" strokeWidth={1.5} />
    </span>
  );
}

/** The destination's activities, keyed by id (for item details). */
export function useActivityMap(destinationId: string | undefined) {
  const q = useQuery(`activities:${destinationId ?? "none"}`, () => (destinationId ? catalogService.activities(destinationId) : Promise.resolve([])));
  const map = new Map<string, Activity>();
  if (q.status === "success") q.data.forEach((a) => map.set(a.id, a));
  return { query: q, map };
}

const hours = (a: Activity) => (a.opens && a.closes ? `${formatTime(a.opens)} – ${formatTime(a.closes)}` : "Open all day");
const duration = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ""}` : `${min} min`);

/** Item detail sheet (TL, I1). `actions` holds the edit buttons on I1; with `trip` it says how to get there and, once the activity is over, asks for a rating. */
export function ItemSheet({
  trip,
  item,
  day,
  activity,
  onClose,
  actions,
  children,
}: {
  trip?: TripWithDestination;
  item: ItineraryItem | null;
  day?: ItineraryDay;
  activity?: Activity;
  onClose: () => void;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const today = useToday();
  const nowTime = useNowTime();
  const place = trip && item ? placeFor(item, activity, trip.destination, trip.hotel) : null;
  const over = !!trip && !!item && !!day && item.kind === "activity" && canRate(trip) && hasEnded(day, item, activity, today, nowTime);
  return (
    <Sheet
      open={!!item}
      onClose={onClose}
      title={item?.title ?? ""}
      description={
        item && (
          <span className="tabular">
            {day ? `${formatWeekday(day.date)} · ` : ""}
            {formatTime(item.time)}
            {item.area ? ` · ${item.area}` : ""}
          </span>
        )
      }
      footer={actions}
    >
      {item && (
        <div className="space-y-4">
          {item.code && (
            <p className="flex items-center gap-2 text-sm text-ink-2">
              Flight <span className="font-mono text-base text-ink">{item.code}</span>
            </p>
          )}
          {activity ? (
            <>
              <div className="flex flex-wrap gap-1.5">
                <Stamp tone="sand">{interestLabel(activity.category)}</Stamp>
                {activity.priceHint && <Stamp tone="ink">{activity.priceHint}</Stamp>}
              </div>
              <p className="max-w-[60ch] text-base text-ink-2">{activity.blurb}</p>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-md bg-sunken px-3 py-2.5">
                  <dt className="text-ink-3">Hours</dt>
                  <dd className="mt-0.5 text-ink tabular">{hours(activity)}</dd>
                </div>
                <div className="rounded-md bg-sunken px-3 py-2.5">
                  <dt className="text-ink-3">Takes about</dt>
                  <dd className="mt-0.5 text-ink tabular">{duration(activity.durationMin)}</dd>
                </div>
              </dl>
            </>
          ) : (
            <p className="text-base text-ink-2">{fixedItemNote(item.kind)}</p>
          )}
          {over && <RateActivity key={item.id} trip={trip} item={item} inSheet />}
          {place && <GetThere place={place} />}
          {children}
        </div>
      )}
    </Sheet>
  );
}

function fixedItemNote(kind: ItineraryItemKind): string {
  switch (kind) {
    case "flight":
      return "Your boarding pass and booking live in your Wallet.";
    case "transfer":
      return "Allow extra time with luggage. The pick-up details are under Transport.";
    case "checkin":
      return "Check-in usually opens at 3:00 PM. Ask the hotel to hold your bags if you arrive early.";
    case "meal":
      return "A table near your plans. Book ahead in high season.";
    default:
      return "Time to rest or wander. Nothing booked.";
  }
}

/**
 * TL timeline body: horizontal day chips, a vertical hour list joined by the dashed route line,
 * flight codes in mono and a “Now” marker while traveling (PROTOTYPE_SPEC §7-H).
 */
export function TimelineView({
  days,
  today,
  nowTime,
  showNow,
  onOpen,
  footer,
  dayAside,
}: {
  days: ItineraryDay[];
  today: string;
  nowTime: string;
  showNow: boolean;
  onOpen: (item: ItineraryItem, day: ItineraryDay) => void;
  footer?: ReactNode;
  /** shown next to the day heading, e.g. the weather while traveling (S6) */
  dayAside?: (day: ItineraryDay) => ReactNode;
}) {
  const todayIndex = days.findIndex((d) => d.date === today);
  const [index, setIndex] = useState(todayIndex >= 0 ? todayIndex : 0);
  const chipsRef = useRef<HTMLDivElement>(null);
  // Keep the chosen day chip in view (e.g. the last day of a trip on a phone). Scrolls the row only, never the page.
  useEffect(() => {
    const row = chipsRef.current;
    const chip = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (row && chip) row.scrollLeft = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
  }, [index]);
  const day = days[Math.min(index, days.length - 1)];
  if (!day) return null;
  const nowHere = showNow && day.date === today;
  const nowAfter = nowHere ? day.items.filter((i) => minutesOf(i.time) <= minutesOf(nowTime)).length : -1;

  return (
    <div>
      <div ref={chipsRef} className="scrollbar-none relative -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0" role="group" aria-label="Days">
        {days.map((d, i) => (
          <button
            key={d.date}
            type="button"
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
            className={cn(
              "stamp hit-44 h-9 shrink-0 px-3 transition-colors duration-fast",
              i === index ? "border-olive-600 bg-olive-600 text-white" : "text-ink-2 hover:border-line-strong",
            )}
          >
            {formatStampDay(d.date)}
          </button>
        ))}
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-sans text-sm font-semibold tracking-normal text-ink-2">
          Day {index + 1} · {formatWeekday(day.date)}
        </h2>
        {dayAside?.(day)}
      </div>
      <ol className="relative">
        {day.items.map((item, i) => (
          <li key={item.id}>
            {i === nowAfter && <NowMarker time={nowTime} />}
            <div className="relative flex gap-3">
              <span className="w-[4.5rem] shrink-0 pt-2.5 text-right text-sm text-ink-2 tabular">{formatTime(item.time)}</span>
              <span className="relative flex flex-col items-center">
                <ItemIcon kind={item.kind} />
                {i < day.items.length - 1 && <RouteLine direction="y" className="my-1 min-h-6 flex-1" />}
              </span>
              <button
                type="button"
                onClick={() => onOpen(item, day)}
                className="mb-3 min-w-0 flex-1 rounded-md px-2 py-1.5 text-left transition-colors duration-fast hover:bg-sunken/60"
              >
                <span className="block text-base font-medium text-ink">{item.title}</span>
                <span className="flex flex-wrap items-center gap-x-2 text-sm text-ink-3">
                  {item.code && <span className="font-mono text-ink-2">{item.code}</span>}
                  {item.area && <span>{item.area}</span>}
                  {item.travelFromPrev && (
                    <span className="inline-flex items-center gap-1">
                      <Clock aria-hidden className="size-3.5" strokeWidth={1.5} />
                      {item.travelFromPrev}
                    </span>
                  )}
                </span>
              </button>
            </div>
          </li>
        ))}
        {nowAfter === day.items.length && (
          <li>
            <NowMarker time={nowTime} />
          </li>
        )}
      </ol>
      {footer}
    </div>
  );
}

function NowMarker({ time }: { time: string }) {
  return (
    <div className="my-1 flex items-center gap-3">
      <span className="sr-only">Now, {formatTime(time)}</span>
      <span aria-hidden className="w-[4.5rem] shrink-0 text-right font-mono text-xs font-medium tracking-[0.08em] text-olive-700 uppercase">Now</span>
      <span className="relative flex w-9 justify-center">
        <span className="size-2.5 rounded-full bg-olive-600 ring-4 ring-olive-100" />
      </span>
      <span className="h-px flex-1 bg-olive-500" />
    </div>
  );
}
