"use client";
// TL · Timeline — PROTOTYPE_SPEC §7-H. Day chips, hour list on the dashed route line, flight codes in mono,
// a “Now” marker while traveling. Item → its detail sheet · (View full itinerary) → I1.
import { useState } from "react";
import type { ItineraryDay, ItineraryItem } from "@/lib/types";
import { ButtonLink } from "@/components/Button";
import { EmptyState, ErrorState, LoadingBlock, Skeleton } from "@/components/Feedback";
import { InnerHeader } from "@/components/shell/Headers";
import { formatRange } from "@/lib/format";
import { formatTemp, SKY_ICON, weatherFor } from "@/lib/weather";
import { tripsService, type TripWithDestination } from "@/services/trips";
import { useQuery } from "@/services/useQuery";
import { ItemSheet, TimelineView, useActivityMap } from "../_shared/ItineraryParts";
import { activityToRate } from "@/lib/feedback";
import { RateActivity } from "../_shared/RateActivity";
import { useNowTime, useReviewState, useRouteId, useToday } from "../_shared/hooks";

export function TLTimeline() {
  const id = useRouteId();
  const trip = useQuery(`trip:${id}`, () => tripsService.get(id));
  return (
    <>
      <InnerHeader title="Timeline" back={`/trips/${id}`} sub={trip.status === "success" ? `${trip.data.destination.city} · ${formatRange(trip.data.startDate, trip.data.endDate)}` : undefined} />
      {trip.status === "loading" && <TimelineSkeleton />}
      {trip.status === "error" && <ErrorState body={trip.error} onRetry={trip.retry} />}
      {trip.status === "success" && <TripTimeline trip={trip.data} />}
    </>
  );
}

/** The timeline with its item sheet; also used inside the trip hub (T2 › Timeline). */
export function TripTimeline({ trip }: { trip: TripWithDestination }) {
  const { id: tripId, itinerary: days, destinationId } = trip;
  const traveling = trip.status === "traveling";
  const review = useReviewState();
  const today = useToday();
  const nowTime = useNowTime();
  const { map } = useActivityMap(destinationId);
  const [open, setOpen] = useState<{ item: ItineraryItem; day: ItineraryDay } | null>(null);
  // Review state "now-marker" pins today to day 2 so the marker shows without changing the demo date.
  const previewNow = review === "now-marker" && days[1];
  const effectiveToday = previewNow ? days[1].date : today;

  if (days.length === 0)
    return (
      <EmptyState
        title="No timeline yet."
        body="Swipe a few activities and run your itinerary. Your days will show up here."
        illustration="route"
        action={<ButtonLink href={`/trips/${tripId}/swipe`}>Swipe activities</ButtonLink>}
      />
    );

  const rate = activityToRate(trip, map, today, nowTime);

  return (
    <>
      {rate && <RateActivity key={rate.item.id} trip={trip} item={rate.item} className="mb-5" />}
      <TimelineView
        days={days}
        today={effectiveToday}
        nowTime={previewNow ? "14:10" : nowTime}
        dayAside={traveling || previewNow ? (d) => <DayWeather destinationId={destinationId} date={d.date} /> : undefined}
        showNow={traveling || !!previewNow}
        onOpen={(item, day) => setOpen({ item, day })}
        footer={
          <ButtonLink href={`/trips/${tripId}/itinerary`} variant="secondary" className="mt-4">
            View full itinerary
          </ButtonLink>
        }
      />
      <ItemSheet trip={trip} item={open?.item ?? null} day={open?.day} activity={open?.item.activityId ? map.get(open.item.activityId) : undefined} onClose={() => setOpen(null)} />
    </>
  );
}

export function TimelineSkeleton({ label = "Loading the timeline" }: { label?: string }) {
  return (
    <LoadingBlock label={label}>
      <div className="mb-5 flex gap-2">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-9 w-20 rounded-[9px]" />)}
      </div>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="mb-4 flex items-center gap-3">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="size-9 rounded-full" />
          <Skeleton className="h-10 flex-1" />
        </div>
      ))}
    </LoadingBlock>
  );
}

/** Weather for a day of the trip while traveling (S6) [A: mock, deterministic]. */
function DayWeather({ destinationId, date }: { destinationId: string; date: string }) {
  const w = weatherFor(destinationId, date);
  const Icon = SKY_ICON[w.sky];
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-ink-2 tabular">
      <Icon aria-hidden className="size-4 text-info" strokeWidth={1.75} />
      {formatTemp(w.highF)} · {w.label}
      {w.note && <span className="text-ink-3">· {w.note}</span>}
    </span>
  );
}
