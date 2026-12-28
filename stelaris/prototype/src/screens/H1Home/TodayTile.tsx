"use client";
// H1 · Traveling state (S6) — PROTOTYPE_SPEC §7-B. The Next trip tile becomes **Today**: the current or next item
// with its time, a weather chip, and a check-in banner when a flight is ≤ 24 h away
// (“Check-in is open for AA124 to Miami” [Open boarding pass] → the gate view in one tap).
import Link from "next/link";
import { ArrowRight, Plane } from "lucide-react";
import type { WalletDoc } from "@/lib/types";
import { cn } from "@/lib/cn";
import { activityToRate, hasEnded } from "@/lib/feedback";
import { formatTime, parseDate } from "@/lib/format";
import { inMinutes, openCheckIn, todayOnTrip } from "@/lib/travel";
import { formatTemp, SKY_ICON, weatherFor } from "@/lib/weather";
import { ButtonLink } from "@/components/Button";
import { BentoTile } from "@/components/Layout";
import { Stamp } from "@/components/Stamp";
import type { TripWithDestination } from "@/services/trips";
import { ItemIcon, useActivityMap } from "../_shared/ItineraryParts";
import { PassNotification } from "../_shared/PassNotification";
import { RateActivity } from "../_shared/RateActivity";
import { Photo } from "@/components/Photo";

const weekday = (iso: string) => parseDate(iso).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

export function TodayTile({
  trip,
  date,
  time,
  docs,
  homeCity,
  units = "imperial",
}: {
  trip: TripWithDestination;
  date: string;
  time: string;
  docs: WalletDoc[];
  homeCity: string;
  units?: "imperial" | "metric";
}) {
  const { map } = useActivityMap(trip.destinationId);
  const ctx = todayOnTrip(trip, date, time);
  const d = trip.destination;
  if (!ctx) return null;
  const w = weatherFor(d.id, date);
  const Sky = SKY_ICON[w.sky];
  const checkin = openCheckIn(trip, d.city, homeCity, date, time, docs);
  // Once its own duration is over, an activity stops being “Now”.
  const over = !!ctx.current && ctx.current.kind === "activity" && hasEnded({ date }, ctx.current, ctx.current.activityId ? map.get(ctx.current.activityId) : undefined, date, time);
  const focus = (over ? undefined : ctx.current) ?? ctx.next;
  const rate = activityToRate(trip, map, date, time);
  const tomorrow = trip.itinerary[ctx.dayIndex + 1]?.items[0];
  const later = ctx.items.filter((i) => focus && i.time > focus.time).slice(0, 3);

  return (
    <BentoTile className="flex h-full flex-col gap-4">
      {/* Header: where and when, plus the weather */}
      <div className="flex items-start gap-3.5">
        <div className="relative size-14 shrink-0 overflow-hidden rounded-md bg-sunken">
          <Photo src={d.heroPhoto} alt="" fill sizes="56px" className="photo-grade object-cover" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-ink-3 tabular">
            Today · Day {ctx.dayIndex + 1} of {ctx.dayCount}
          </p>
          <h2 className="text-[1.75rem] leading-tight lg:text-3xl">{d.city}</h2>
          <p className="text-sm text-ink-2">{weekday(date)}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1 text-right">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-info-bg px-2.5 py-1 text-sm font-medium text-info tabular">
            <Sky aria-hidden className="size-4" strokeWidth={1.75} />
            {formatTemp(w.highF, units)}
            <span className="sr-only">, </span>
            <span className="font-normal">{w.label}</span>
          </span>
          {w.note && <span className="text-xs text-ink-3">{w.note}</span>}
        </div>
      </div>

      {/* Check-in banner (≤ 24 h before a flight) */}
      {checkin && (
        <div role="status" className="flex flex-col gap-3 rounded-md bg-olive-700 p-4 text-white sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span aria-hidden className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15">
              <Plane className="size-[18px]" strokeWidth={1.5} />
            </span>
            <div>
              <p className="text-base font-semibold text-white">
                Check-in is open for <span className="font-mono">{checkin.code}</span> to {checkin.toCity}.
              </p>
              <p className="text-sm text-white/80 tabular">
                {checkin.date === date ? "Today" : "Tomorrow"} at {formatTime(checkin.time)} · {inMinutes(checkin.minutesAway)}
              </p>
            </div>
          </div>
          <ButtonLink
            href={checkin.docId ? `/wallet/${checkin.docId}?gate=1` : "/wallet?tab=bookings"}
            variant="inverse"
            size="sm"
            className="shrink-0 self-start sm:self-auto"
          >
            {checkin.docId ? "Open boarding pass" : "Find boarding pass"}
          </ButtonLink>
        </div>
      )}

      {checkin?.docId && checkin.date === date && <PassNotification docId={checkin.docId} offerOnly />}

      {rate && <RateActivity key={rate.item.id} trip={trip} item={rate.item} />}

      {/* The current or next item */}
      {focus ? (
        <Link
          href={`/trips/${trip.id}/timeline`}
          className="group flex items-start gap-4 rounded-md border border-line bg-paper/60 p-4 transition-colors duration-fast hover:border-line-strong"
        >
          <ItemIcon kind={focus.kind} className="size-11 bg-olive-100 [&_svg]:size-5" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {ctx.current === focus ? (
                <Stamp tone="olive">Now</Stamp>
              ) : (
                <Stamp tone="ink">Next · {ctx.nextIn !== undefined ? inMinutes(ctx.nextIn) : ""}</Stamp>
              )}
              <span className="text-sm text-ink-2 tabular">{formatTime(focus.time)}</span>
            </div>
            <p className="mt-1.5 text-xl leading-snug text-ink">
              {focus.title}
              {focus.code && <span className="ml-2 font-mono text-base text-ink-2">{focus.code}</span>}
            </p>
            {(focus.area || focus.travelFromPrev) && (
              <p className="mt-0.5 text-sm text-ink-2">{[focus.area, focus.travelFromPrev].filter(Boolean).join(" · ")}</p>
            )}
          </div>
          <ArrowRight aria-hidden className="mt-1 size-[18px] shrink-0 text-ink-3 transition-colors duration-fast group-hover:text-olive-700" strokeWidth={1.5} />
        </Link>
      ) : (
        <div className="rounded-md border border-dashed border-line-strong p-4">
          <p className="text-base text-ink">That&rsquo;s it for today.</p>
          {tomorrow && (
            <p className="mt-0.5 text-sm text-ink-2">
              Tomorrow starts at {formatTime(tomorrow.time)} with {tomorrow.title.charAt(0).toLowerCase() + tomorrow.title.slice(1)}.
            </p>
          )}
        </div>
      )}

      {/* Later today */}
      {later.length > 0 && (
        <div>
          <h3 className="mb-1 font-sans text-sm font-semibold text-ink-2">Later today</h3>
          <ol className="divide-y divide-line">
            {later.map((i) => (
              <li key={i.id} className="flex items-center gap-3 py-2">
                <span className="w-16 shrink-0 text-sm text-ink-2 tabular">{formatTime(i.time)}</span>
                <span className={cn("min-w-0 flex-1 truncate text-sm text-ink")}>
                  {i.title}
                  {i.code && <span className="ml-1.5 font-mono text-ink-2">{i.code}</span>}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
        <ButtonLink href={`/trips/${trip.id}/timeline`} size="sm" iconEnd={<ArrowRight aria-hidden className="size-4" strokeWidth={1.75} />}>
          Open timeline
        </ButtonLink>
        <Link href={`/trips/${trip.id}`} className="text-sm font-semibold text-olive-700 underline-offset-4 hover:underline">
          Trip details
        </Link>
      </div>
    </BentoTile>
  );
}
