"use client";
// HT · Hotels — PROTOTYPE_SPEC §7-E (Free). “Book on partner sites” [Google Hotels] [Expedia] pre-filled from
// linkBuilders (new tab, “You'll book on their site.”), “Good areas to stay” (3 tiles, informational),
// (Already booked?) [Add booking] → WL2. Members see their proposal's hotels. Everyone gets “Hotels by country”.
import { BedDouble, MapPin } from "lucide-react";
import { ButtonLink } from "@/components/Button";
import { ErrorState, LoadingBlock, Skeleton } from "@/components/Feedback";
import { BentoTile, TileHeader } from "@/components/Layout";
import { PartnerLink } from "@/components/PartnerLink";
import { formatRange, nightsBetween, pluralize } from "@/lib/format";
import { travelersLabel } from "@/lib/labels";
import { expediaHotels, googleHotels } from "@/lib/linkBuilders";
import { useCurrentUser } from "@/services/session";
import { tripsService, type TripWithDestination } from "@/services/trips";
import { useQuery } from "@/services/useQuery";
import { HotelsByCountry } from "./HotelsByCountry";
import { FlowFrame } from "../_shared/FlowFrame";
import { MemberHotels } from "../_shared/MemberOptions";
import { useReviewState, useRouteId } from "../_shared/hooks";
import { useBrandName } from "@/store/brand";
import { TextReveal } from "@/components/TextReveal";

export function HTHotels() {
  const id = useRouteId();
  const trip = useQuery(`trip:${id}`, () => tripsService.get(id));
  const t = trip.status === "success" ? trip.data : null;
  return (
    <FlowFrame
      step={1}
      title="Where to stay"
      sub={t ? `${t.destination.city} · ${formatRange(t.startDate, t.endDate)}` : undefined}
      back={`/trips/${id}/itinerary`}
      bar={<ButtonLink href={`/trips/${id}/transport`} block className="lg:ml-auto lg:w-auto lg:min-w-56">Next: transport</ButtonLink>}
    >
      {trip.status === "loading" && <FlowSkeleton />}
      {trip.status === "error" && <ErrorState body={trip.error} onRetry={trip.retry} />}
      {t && <Hotels trip={t} />}
    </FlowFrame>
  );
}

function Hotels({ trip }: { trip: TripWithDestination }) {
  const brandName = useBrandName();
  const review = useReviewState();
  const user = useCurrentUser();
  const member = review === "member" || (review !== "free" && user.status === "success" && user.data && user.data.plan !== "free");
  if (member || trip.mode === "rovai") 
    return (
      <div className="grid grid-cols-1 gap-6">
        <MemberHotels trip={trip} />
        <HotelsByCountry key={trip.id} destination={trip.destination} />
      </div>
    );

  const nights = nightsBetween(trip.startDate, trip.endDate);
  // How many of the traveler's planned activities fall in each suggested area.
  const inArea = (name: string) => trip.itinerary.flatMap((d) => d.items).filter((i) => i.kind === "activity" && i.area === name).length;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
      <BentoTile className="lg:col-span-7">
        <TileHeader title="Book on partner sites" />
        <p className="-mt-2 text-base text-ink-2">
          Searches open with {trip.destination.city}, {formatRange(trip.startDate, trip.endDate)} ({pluralize(nights, "night")}) and {travelersLabel(trip.travelers).toLowerCase()} filled in.
        </p>
        <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <PartnerLink href={googleHotels(trip)} label="Google Hotels" />
          <PartnerLink href={expediaHotels(trip)} label="Expedia" />
        </div>
        <p className="mt-3 text-sm text-ink-3">You&rsquo;ll book on their site. {brandName} doesn&rsquo;t charge you for it.</p>
      </BentoTile>

      <BentoTile tone="sunken" wash="clay" className="flex flex-col justify-between gap-4 lg:col-span-5">
        <div>
          <span aria-hidden className="mb-3 flex size-10 items-center justify-center rounded-full bg-surface text-olive-600">
            <BedDouble className="size-5" strokeWidth={1.5} />
          </span>
          <TextReveal as="h2" mode="scroll" className="text-xl">Already booked?</TextReveal>
          <p className="mt-1 text-base text-ink-2">Add the confirmation. We&rsquo;ll keep it with this trip and in your Wallet.</p>
        </div>
        <ButtonLink href={`/wallet/add?trip=${trip.id}&type=booking`} variant="secondary" className="self-start">
          Add booking
        </ButtonLink>
      </BentoTile>

      <div className="lg:col-span-12">
        <HotelsByCountry key={trip.id} destination={trip.destination} />
      </div>

      <section className="lg:col-span-12" aria-labelledby="areas">
        <TextReveal as="h2" mode="scroll" id="areas" className="mt-2 mb-1 text-2xl">Good areas to stay</TextReveal>
        <p className="mb-4 text-sm text-ink-3">Based on your itinerary. For guidance only.</p>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {trip.destination.areas.slice(0, 3).map((a) => {
            const n = inArea(a.name);
            return (
              <li key={a.name} className="tile-wash tile-wash-auto rounded-lg border border-line bg-surface p-4 shadow-card">
                <p className="flex items-center gap-2 font-display text-xl">
                  <MapPin aria-hidden className="size-4 text-olive-600" strokeWidth={1.75} />
                  {a.name}
                </p>
                <p className="mt-2 text-base text-ink-2">{a.why}</p>
                {n > 0 && <p className="mt-3 text-sm text-olive-700">{pluralize(n, "of your activities is", "of your activities are")} here</p>}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

export function FlowSkeleton() {
  return (
    <LoadingBlock label="Loading">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Skeleton className="h-48 lg:col-span-7" />
        <Skeleton className="h-48 lg:col-span-5" />
        <Skeleton className="h-32 lg:col-span-12" />
      </div>
    </LoadingBlock>
  );
}
