"use client";
// RV · Review & save — PROTOTYPE_SPEC §7-E. Summary bento: trip · itinerary · hotel · transport · documents needed
// (“Passport valid until at least Nov 2027”). Free: two paths — Plan it yourself [Save trip] → T2 `planned`,
// toast “Trip saved.” · Let Rovai handle it (olive-700) → P1. Members: [Send to my advisor] → M1.
import { ME, personKey } from "@/lib/people";
import { usePeople } from "../_shared/people";
import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BedDouble, CalendarDays, CarFront, CircleAlert, CircleCheck, IdCard, Route } from "lucide-react";
import { Button, ButtonLink } from "@/components/Button";
import { ErrorState } from "@/components/Feedback";
import { BentoTile } from "@/components/Layout";
import { StatusStamp } from "@/components/Stamp";
import { formatDate, formatMonthYear, formatRange, formatTime, nightsBetween, parseDate, pluralize, toISODate } from "@/lib/format";
import { travelersLabel } from "@/lib/labels";
import { useCurrentUser } from "@/services/session";
import { pickupOf, tripsService, type TripWithDestination } from "@/services/trips";
import { walletService } from "@/services/wallet";
import { memberService } from "@/services/member";
import { useAction, useQuery } from "@/services/useQuery";
import { FlowFrame } from "../_shared/FlowFrame";
import { useReviewState, useRouteId } from "../_shared/hooks";
import { FlowSkeleton } from "../HTHotels/HTHotels";
import { useBrandName } from "@/store/brand";
import { Photo } from "@/components/Photo";
import { TextReveal } from "@/components/TextReveal";

/** Many countries ask for a passport valid 6 months past the return date. */
function passportNeededUntil(endDate: string): string {
  const d = parseDate(endDate);
  d.setUTCMonth(d.getUTCMonth() + 6);
  return toISODate(d);
}

export function RVReview() {
  const id = useRouteId();
  const trip = useQuery(`trip:${id}`, () => tripsService.get(id));
  const t = trip.status === "success" ? trip.data : null;
  return (
    <FlowFrame step={3} title="Review your trip" sub={t ? `${t.destination.city} · ${formatRange(t.startDate, t.endDate)}` : undefined} back={`/trips/${id}/transport`}>
      {trip.status === "loading" && <FlowSkeleton />}
      {trip.status === "error" && <ErrorState body={trip.error} onRetry={trip.retry} />}
      {t && <Review trip={t} />}
    </FlowFrame>
  );
}

function Review({ trip }: { trip: TripWithDestination }) {
  const brandName = useBrandName();
  const router = useRouter();
  const review = useReviewState();
  const user = useCurrentUser();
  const docs = useQuery("wallet", walletService.list);
  const save = useAction(tripsService.save);
  const send = useAction(memberService.sendToRovai);
  const me = user.status === "success" ? user.data : null;
  const member = review === "member" || (review !== "free" && !!me && me.plan !== "free");

  const d = trip.destination;
  const days = trip.itinerary.length;
  const activities = trip.itinerary.flatMap((x) => x.items).filter((i) => i.kind === "activity").length;
  const pickup = pickupOf(trip);
  const others = trip.transport.filter((x) => x.id !== pickup?.id);
  const needUntil = passportNeededUntil(trip.endDate);
  const people = usePeople();
  const passport = docs.status === "success" ? docs.data.find((x) => x.type === "passport" && personKey(x, people) === ME) : undefined;
  const passportOk = passport?.expiresAt ? passport.expiresAt >= needUntil : undefined;
  const saved = trip.status !== "draft";

  const onSave = async () => {
    if (await save.run(trip.id)) {
      toast.success("Trip saved.");
      router.push(`/trips/${trip.id}`);
    } else toast.error("We couldn't save your trip. Check your connection and try again.");
  };
  const onSend = async () => {
    if (await send.run(trip.id)) {
      toast.success("Sent to your advisor.");
      router.push(`/trips/${trip.id}/status`);
    } else toast.error("We couldn't send it. Check your connection and try again.");
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
      {/* Trip */}
      <BentoTile className="p-1.5! lg:col-span-6 lg:row-span-2">
        <div className="relative aspect-[16/10] overflow-hidden rounded-md bg-sunken">
          <Photo src={d.heroPhoto} alt={d.heroAlt} fill sizes="(min-width: 1024px) 40vw, 100vw" className="photo-grade object-cover" />
        </div>
        <div className="px-3.5 pt-4 pb-3">
          <p className="text-sm text-ink-3">{d.country}</p>
          <h2 className="text-3xl leading-tight">{d.city}</h2>
          <p className="mt-2 flex items-center gap-1.5 text-base text-ink-2 tabular">
            <CalendarDays aria-hidden className="size-4 text-ink-3" strokeWidth={1.5} />
            {formatRange(trip.startDate, trip.endDate)} · {pluralize(nightsBetween(trip.startDate, trip.endDate), "night")} · {travelersLabel(trip.travelers)}
          </p>
          <StatusStamp status={trip.status} className="mt-3" />
        </div>
      </BentoTile>

      <SummaryTile className="lg:col-span-3" icon={<Route strokeWidth={1.5} />} title="Itinerary" href={`/trips/${trip.id}/itinerary`} edit="Edit itinerary">
        {days ? `${pluralize(days, "day")} · ${pluralize(activities, "activity", "activities")}` : "Not built yet"}
      </SummaryTile>
      <SummaryTile className="lg:col-span-3" icon={<BedDouble strokeWidth={1.5} />} title="Hotel" href={`/trips/${trip.id}/hotels`} edit={trip.hotel ? "Change" : "Find a hotel"}>
        {trip.hotel ? (
          <>
            {trip.hotel.title}
            {trip.hotel.confirmation && <span className="block font-mono text-sm text-ink-3">{trip.hotel.confirmation}</span>}
          </>
        ) : (
          "Not booked yet"
        )}
      </SummaryTile>
      <SummaryTile className="lg:col-span-3" icon={<CarFront strokeWidth={1.5} />} title="Transport" href={`/trips/${trip.id}/transport`} edit="Edit transport">
        {pickup ? `Pick-up ${formatDate(pickup.date!)} · ${formatTime(pickup.time!)}` : "No pick-up yet"}
        {others.length > 0 && <span className="block text-sm text-ink-3">+ {pluralize(others.length, "booking")}</span>}
      </SummaryTile>
      <SummaryTile
        className="lg:col-span-3"
        icon={passportOk === false ? <CircleAlert strokeWidth={1.5} /> : <IdCard strokeWidth={1.5} />}
        tone={passportOk === false ? "warning" : "olive"}
        title="Documents needed"
        href={passport ? `/wallet/${passport.id}` : `/wallet/add?trip=${trip.id}&type=passport`}
        edit={passport ? "View passport" : "Add passport"}
      >
        Passport valid until at least {formatMonthYear(needUntil)}
        {passportOk === true && (
          <span className="mt-1 flex items-center gap-1 text-sm text-success">
            <CircleCheck aria-hidden className="size-4" strokeWidth={1.75} /> Yours is valid until {formatMonthYear(passport!.expiresAt!)}
          </span>
        )}
        {passportOk === false && <span className="mt-1 block text-sm text-warning">Yours expires {formatMonthYear(passport!.expiresAt!)}. Renew it before you go.</span>}
      </SummaryTile>

      {/* The choice */}
      {trip.mode === "rovai" ? (
        <BentoTile tone="sunken" className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between lg:col-span-12">
          <p className="text-base text-ink-2">{trip.advisorName ?? "Your advisor"} is handling this trip. Follow each step on its status page.</p>
          <ButtonLink href={`/trips/${trip.id}/status`}>See status</ButtonLink>
        </BentoTile>
      ) : saved && !member ? (
        <BentoTile tone="sunken" className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between lg:col-span-12">
          <p className="text-base text-ink-2">This trip is saved. You can keep editing it from the trip page.</p>
          <ButtonLink href={`/trips/${trip.id}`}>Go to trip</ButtonLink>
        </BentoTile>
      ) : member ? (
        <BentoTile wash="olive" className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between lg:col-span-12">
          <div>
            <TextReveal as="h2" mode="scroll" className="text-2xl">Ready for your advisor?</TextReveal>
            <p className="mt-1 text-base text-ink-2">They&rsquo;ll plan, quote and book it. You approve everything.</p>
          </div>
          <Button onClick={onSend} loading={send.pending} className="w-full sm:w-auto">Send to my advisor</Button>
        </BentoTile>
      ) : (
        <>
          <BentoTile className="flex flex-col lg:col-span-6">
            <TextReveal as="h2" mode="scroll" className="text-2xl">Plan it yourself</TextReveal>
            <p className="mt-1 mb-5 text-base text-ink-2">Save your trip and book on partner sites.</p>
            <Button onClick={onSave} loading={save.pending} className="mt-auto w-full sm:w-auto sm:self-start">Save trip</Button>
          </BentoTile>
          <div className="tile-wash tile-wash-dark flex flex-col rounded-lg bg-olive-700 p-5 text-white shadow-card-dark lg:col-span-6 lg:p-6">
            <TextReveal as="h2" mode="scroll" className="text-2xl text-white">{`Let ${brandName} handle it`}</TextReveal>
            <p className="mt-1 mb-5 text-base text-white/85">Our team plans, quotes and books it. You approve everything.</p>
            <ButtonLink href={`/plans?trip=${trip.id}`} variant="inverse" className="mt-auto w-full sm:w-auto sm:self-start">Let {brandName} handle it</ButtonLink>
          </div>
        </>
      )}
    </div>
  );
}

function SummaryTile({
  icon,
  tone = "olive",
  title,
  href,
  edit,
  children,
  className,
}: {
  icon: ReactNode;
  tone?: "olive" | "warning";
  title: string;
  href: string;
  edit: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <BentoTile className={"flex flex-col " + (className ?? "")}>
      <span aria-hidden className={"mb-3 flex size-9 items-center justify-center rounded-full [&_svg]:size-[18px] " + (tone === "warning" ? "bg-warning-bg text-warning" : "bg-olive-50 text-olive-600")}>
        {icon}
      </span>
      <h2 className="font-sans text-sm font-semibold tracking-normal text-ink-2">{title}</h2>
      <div className="mt-1 mb-3 text-base text-ink">{children}</div>
      <Link href={href} className="mt-auto self-start text-sm font-semibold text-olive-700 underline-offset-2 hover:underline">
        {edit}
      </Link>
    </BentoTile>
  );
}
