"use client";
// TR · Transport — PROTOTYPE_SPEC §7-E (Free). “Getting there”: [Google Flights] [Skyscanner] pre-filled with
// one of their airports → destination, dates and passengers. “Getting around”: Transfer · Car rental · Bikes ·
// Public transport, with tips and partner links. Pick-up tile with (Change) → sheet. [Continue] → RV.
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Bike, Bus, CarFront, CarTaxiFront, PlaneTakeoff } from "lucide-react";
import { Button, ButtonLink } from "@/components/Button";
import { Chip } from "@/components/Controls";
import { Input, Label } from "@/components/Field";
import { Banner, ErrorState } from "@/components/Feedback";
import { BentoTile, TileHeader } from "@/components/Layout";
import { Sheet } from "@/components/Overlay";
import { PartnerLink } from "@/components/PartnerLink";
import { eachDay, formatDate, formatRange, formatTime, formatWeekday, hhmmOf } from "@/lib/format";
import { googleFlights, skyscanner, webSearch } from "@/lib/linkBuilders";
import { useCurrentUser } from "@/services/session";
import { pickupOf, tripsService, type TripWithDestination } from "@/services/trips";
import { useAction, useQuery } from "@/services/useQuery";
import { FlowFrame } from "../_shared/FlowFrame";
import { MemberTransport } from "../_shared/MemberOptions";
import { DepartureAirport, useDeparture } from "../_shared/DepartureAirport";
import { useReviewState, useRouteId } from "../_shared/hooks";
import { FlowSkeleton } from "../HTHotels/HTHotels";

type Mode = "transfer" | "car" | "bikes" | "public";

const MODES: { id: Mode; label: string; icon: typeof CarFront }[] = [
  { id: "transfer", label: "Transfer", icon: CarTaxiFront },
  { id: "car", label: "Car rental", icon: CarFront },
  { id: "bikes", label: "Bikes", icon: Bike },
  { id: "public", label: "Public transport", icon: Bus },
];

/** General tips (placeholder copy until destination-specific guides exist). */
function tipsFor(mode: Mode, t: TripWithDestination): { tips: string[]; links: { label: string; href: string }[] } {
  const { city, airportCode, airportName } = t.destination;
  switch (mode) {
    case "transfer":
      return {
        tips: [`Pre-book a pick-up from ${airportName} for arrival day. It's the calmest way in with luggage.`, "Share your flight number so the driver tracks delays."],
        links: [{ label: "Search airport transfers", href: webSearch(`${airportCode} airport private transfer ${city}`) }],
      };
    case "car":
      return {
        tips: ["Book at the airport desk to skip a city pick-up.", "Check parking at your hotel before you book. Old towns often restrict cars."],
        links: [{ label: `Car rental at ${airportCode}`, href: webSearch(`car rental ${airportCode} airport`) }],
      };
    case "bikes":
      return {
        tips: ["Rent for the days your plans cluster in one area.", "E-bikes help on hills. Ask for a lock and a helmet."],
        links: [{ label: `Bike rental in ${city}`, href: webSearch(`bike rental ${city}`) }],
      };
    default:
      return {
        tips: [`Buses and metro reach most of your areas in ${city}.`, "Buy a day pass if you'll ride more than twice a day."],
        links: [{ label: `${city} public transport`, href: webSearch(`${city} public transport tickets`) }],
      };
  }
}

export function TRTransport() {
  const id = useRouteId();
  const trip = useQuery(`trip:${id}`, () => tripsService.get(id));
  const t = trip.status === "success" ? trip.data : null;
  return (
    <FlowFrame
      step={2}
      title="Getting there & around"
      sub={t ? `${t.destination.city} · ${formatRange(t.startDate, t.endDate)}` : undefined}
      back={`/trips/${id}/hotels`}
      bar={<ButtonLink href={`/trips/${id}/review`} block className="lg:ml-auto lg:w-auto lg:min-w-56">Continue</ButtonLink>}
    >
      {trip.status === "loading" && <FlowSkeleton />}
      {trip.status === "error" && <ErrorState body={trip.error} onRetry={trip.retry} />}
      {t && <Transport trip={t} />}
    </FlowFrame>
  );
}

function Transport({ trip }: { trip: TripWithDestination }) {
  const review = useReviewState();
  const user = useCurrentUser();
  const [mode, setMode] = useState<Mode>("transfer");
  const [editing, setEditing] = useState(false);
  const me = user.status === "success" ? user.data : null;
  const airports = me?.homeAirports ?? [];
  const [home, setHome] = useDeparture(airports);
  const member = review === "member" || (review !== "free" && me && me.plan !== "free");
  if (member || trip.mode === "rovai") return <MemberTransport trip={trip} />;

  const d = trip.destination;
  const passengers = trip.travelers.adults + trip.travelers.children;
  const around = tipsFor(mode, trip);
  const pickup = pickupOf(trip) ?? { date: trip.startDate, time: "11:30", place: d.airportName, title: "Airport pick-up" };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
      <BentoTile className="lg:col-span-7">
        <TileHeader title="Getting there" />
        {home ? (
          <>
            <p className="-mt-2 flex flex-wrap items-center gap-x-2 text-base text-ink-2">
              <span className="font-mono text-ink">{home}</span>
              <PlaneTakeoff aria-hidden className="size-4 text-ink-3" strokeWidth={1.5} />
              <span className="font-mono text-ink">{d.airportCode}</span>
              <span>
                · {formatRange(trip.startDate, trip.endDate)} · {passengers} {passengers === 1 ? "passenger" : "passengers"}
              </span>
            </p>
            <DepartureAirport airports={airports} value={home} onChange={setHome} className="mt-4" />
            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <PartnerLink href={googleFlights(trip, home)} label="Google Flights" />
              <PartnerLink href={skyscanner(trip, home)} label="Skyscanner" />
            </div>
            <p className="mt-3 text-sm text-ink-3">
              You&rsquo;ll book on their site. Flying from somewhere else?{" "}
              <Link href="/profile/personal" className="text-olive-700 underline underline-offset-2">Change your airports</Link>
            </p>
          </>
        ) : (
          <Banner tone="info" title="Add your airports" action={<ButtonLink href="/profile/personal" size="sm" variant="secondary">Add airports</ButtonLink>}>
            We use them to fill in flight searches.
          </Banner>
        )}
      </BentoTile>

      <BentoTile wash="slate" className="flex flex-col lg:col-span-5">
        <TileHeader title="Pick-up" />
        <p className="text-base text-ink">
          <span className="tabular">{formatDate(pickup.date!)}</span> · <span className="tabular">{formatTime(pickup.time!)}</span>
        </p>
        <p className="text-base text-ink-2">{pickup.place}</p>
        <p className="mt-2 text-sm text-ink-3">{pickupOf(trip) ? "Saved to your trip." : "Suggested from your arrival. Change it if your flight lands at a different time."}</p>
        <Button variant="secondary" size="sm" className="mt-4 self-start" onClick={() => setEditing(true)}>Change</Button>
      </BentoTile>

      <BentoTile className="lg:col-span-12">
        <TileHeader title="Getting around" />
        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Ways to get around">
          {MODES.map((m) => (
            <Chip key={m.id} selected={mode === m.id} onClick={() => setMode(m.id)} icon={<m.icon aria-hidden className="size-4" strokeWidth={1.5} />}>
              {m.label}
            </Chip>
          ))}
        </div>
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto] md:items-end">
          <ul className="max-w-[60ch] space-y-2 text-base text-ink-2" aria-live="polite">
            {around.tips.map((tip) => (
              <li key={tip} className="flex gap-2.5">
                <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-olive-500" />
                {tip}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            {around.links.map((l) => <PartnerLink key={l.label} href={l.href} label={l.label} />)}
          </div>
        </div>
      </BentoTile>

      <PickupSheet key={String(editing)} open={editing} onClose={() => setEditing(false)} trip={trip} initial={{ date: pickup.date!, time: pickup.time!, place: pickup.place! }} />
    </div>
  );
}

const PICKUP_TIMES = Array.from({ length: 48 }, (_, i) => hhmmOf(i * 30));

function PickupSheet({ open, onClose, trip, initial }: { open: boolean; onClose: () => void; trip: TripWithDestination; initial: { date: string; time: string; place: string } }) {
  const [v, setV] = useState(initial);
  const [error, setError] = useState<string>();
  const save = useAction(tripsService.setPickup);
  const days = eachDay(trip.startDate, trip.endDate);
  const selectClass = "h-11 w-full rounded-sm border border-line-strong bg-surface px-3 text-base text-ink outline-none focus:border-olive-500 focus:ring-[3px] focus:ring-olive-200";

  const submit = async () => {
    if (!v.place.trim()) {
      setError("Enter where to meet.");
      document.getElementById("pu-place")?.focus();
      return;
    }
    if (await save.run(trip.id, { ...v, place: v.place.trim() })) {
      toast.success("Pick-up updated.");
      onClose();
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Change pick-up" size="sm" footer={<Button block onClick={submit} loading={save.pending}>Save pick-up</Button>}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="pu-date">Date</Label>
            <select id="pu-date" value={v.date} onChange={(e) => setV({ ...v, date: e.target.value })} className={selectClass}>
              {days.map((d) => <option key={d} value={d}>{formatWeekday(d)}</option>)}
            </select>
          </div>
          <div>
            <Label htmlFor="pu-time">Time</Label>
            <select id="pu-time" value={v.time} onChange={(e) => setV({ ...v, time: e.target.value })} className={selectClass}>
              {PICKUP_TIMES.map((t) => <option key={t} value={t}>{formatTime(t)}</option>)}
            </select>
          </div>
        </div>
        <Input id="pu-place" label="Place" value={v.place} error={error} onChange={(e) => setV({ ...v, place: e.target.value })} />
        {save.error && <Banner tone="danger" role="alert">{save.error}</Banner>}
      </div>
    </Sheet>
  );
}
