"use client";
// Trip card (T1): postcard, destination, dates, status stamp, advisory tag → T2.
import Link from "next/link";
import type { TripWithDestination } from "@/services/trips";
import { formatRange } from "@/lib/format";
import { cn } from "@/lib/cn";
import { AdvisoryStamp, StatusStamp } from "./Stamp";
import { Skeleton } from "./Feedback";
import { Photo } from "@/components/Photo";

export function TripCard({ trip, className, headingLevel = 3 }: { trip: TripWithDestination; className?: string; headingLevel?: 2 | 3 }) {
  const d = trip.destination;
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <Link
      href={`/trips/${trip.id}`}
      className={cn(
        "tile-wash tile-wash-auto group flex gap-4 rounded-lg border border-line bg-surface p-2 pr-4 shadow-card lift active:scale-[.98] sm:flex-col sm:p-1.5 sm:pr-1.5",
        className,
      )}
    >
      <div className="relative aspect-square w-24 shrink-0 overflow-hidden rounded-md bg-sunken sm:aspect-[16/10] sm:w-full">
        <Photo src={d.heroPhoto} alt={d.heroAlt} fill sizes="(min-width: 640px) 33vw, 96px" className="photo-grade object-cover" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 py-1 sm:px-3 sm:pt-2 sm:pb-3.5">
        <Heading className="truncate text-xl">{d.city}</Heading>
        <p className="text-sm text-ink-2 tabular">{formatRange(trip.startDate, trip.endDate)}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <StatusStamp status={trip.status} />
          {d.advisoryLevel >= 2 && <AdvisoryStamp level={d.advisoryLevel} />}
        </div>
      </div>
    </Link>
  );
}

export function TripCardSkeleton() {
  return (
    <div aria-hidden className="flex gap-4 rounded-lg border border-line bg-surface p-2 shadow-card sm:flex-col sm:p-1.5">
      <Skeleton className="aspect-square w-24 shrink-0 sm:aspect-[16/10] sm:w-full" />
      <span className="flex flex-1 flex-col gap-2 py-2 sm:px-3 sm:pb-4">
        <Skeleton className="h-5 w-2/3 rounded-sm" />
        <Skeleton className="h-4 w-1/2 rounded-sm" />
        <Skeleton className="h-5 w-1/3 rounded-sm" />
      </span>
    </div>
  );
}
