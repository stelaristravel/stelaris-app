"use client";
// Member / Premium views of HT and TR — PROTOTYPE_SPEC §7-E (S4). Options loaded by the Stelaris team, each with
// Approve / Request changes (required note). HT: filter chips All / Luxury / Mid-range / Budget + (View on map).
// TR: flight cards under “Getting there”, category chips Transfer · Car rental · Bikes · Public transport.
import { useState } from "react";
import { List, Map as MapIcon } from "lucide-react";
import type { Option, OptionKind } from "@/lib/types";
import { formatPrice, nightsBetween } from "@/lib/format";
import { Button, ButtonLink } from "@/components/Button";
import { Chip } from "@/components/Controls";
import { EmptyState } from "@/components/Feedback";
import { BentoTile, TileHeader } from "@/components/Layout";
import { Stamp } from "@/components/Stamp";
import { StylizedMap, type MapPin } from "@/components/StylizedMap";
import { ADVISOR } from "@/mocks/people";
import { groupDecision } from "@/services/member";
import type { TripWithDestination } from "@/services/trips";
import { OptionCard, TIER_LABEL } from "./MemberParts";
import { TextReveal } from "@/components/TextReveal";

/** No proposal yet: say where the trip is instead of an empty list. */
function Waiting({ trip, what }: { trip: TripWithDestination; what: string }) {
  const advisor = trip.advisorName ?? ADVISOR.name;
  if (trip.mode !== "team")
    return (
      <EmptyState
        illustration="suitcase"
        title={`Send this trip to your advisor to get ${what}.`}
        body="They plan, quote and book it. You approve every option first."
        action={<ButtonLink href={`/trips/${trip.id}/review`}>Review and send</ButtonLink>}
      />
    );
  return (
    <EmptyState
      illustration="suitcase"
      title={`${advisor} will load ${what} here.`}
      body="You'll get a notification when they're ready. Approve the ones you like or ask for changes."
      action={<ButtonLink href={`/trips/${trip.id}/status`} variant="secondary">See status</ButtonLink>}
    />
  );
}

function Cards({ trip, options, all }: { trip: TripWithDestination; options: Option[]; all: Option[] }) {
  const nights = nightsBetween(trip.startDate, trip.endDate);
  const readOnly = trip.status !== "ready_for_review";
  const advisor = trip.proposal?.advisorName ?? trip.advisorName ?? ADVISOR.name;
  return (
    <div className="grid grid-cols-1 gap-3">
      {options.map((o) => {
        const g = groupDecision(all, o.kind);
        return <OptionCard key={o.id} tripId={trip.id} option={o} nights={nights} groupDecided={g.state !== "pending" && g.option?.id !== o.id} readOnly={readOnly} advisor={advisor} travelers={trip.travelers} />;
      })}
    </div>
  );
}

function ReadOnlyNote({ trip }: { trip: TripWithDestination }) {
  if (trip.status === "ready_for_review") return null;
  return <p className="text-sm text-ink-3">You already answered this proposal. To change something, message {trip.advisorName ?? ADVISOR.name}.</p>;
}

// ---- HT ----

type Tier = "all" | NonNullable<Option["tier"]>;
const TIERS: Tier[] = ["all", "luxury", "mid", "budget"];
// Illustrative positions: the proposal has no coordinates, the map only shows roughly where each option is.
const SPOTS: Omit<MapPin, "label">[] = [
  { x: 0.34, y: 0.36 },
  { x: 0.62, y: 0.6 },
  { x: 0.18, y: 0.66 },
  { x: 0.8, y: 0.28 },
];

export function MemberHotels({ trip }: { trip: TripWithDestination }) {
  const [tier, setTier] = useState<Tier>("all");
  const [map, setMap] = useState(false);
  const all = trip.proposal?.options ?? [];
  const hotels = all.filter((o) => o.kind === "hotel");
  if (!trip.proposal || hotels.length === 0) return <Waiting trip={trip} what="hotel options" />;

  const shown = hotels.filter((o) => tier === "all" || o.tier === tier);
  const nights = nightsBetween(trip.startDate, trip.endDate);

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter by price range" className="scrollbar-none -mx-4 -my-1.5 flex gap-2 overflow-x-auto px-4 py-1.5 sm:mx-0 sm:px-0">
          {TIERS.map((t) => (
            <Chip key={t} selected={tier === t} onClick={() => setTier(t)}>
              {t === "all" ? "All" : TIER_LABEL[t]}
            </Chip>
          ))}
        </div>
        <Button
          variant="ghost"
          size="sm"
          aria-pressed={map}
          onClick={() => setMap((m) => !m)}
          icon={map ? <List aria-hidden className="size-4" strokeWidth={1.75} /> : <MapIcon aria-hidden className="size-4" strokeWidth={1.75} />}
        >
          {map ? "View list" : "View on map"}
        </Button>
      </div>
      <ReadOnlyNote trip={trip} />

      {shown.length === 0 ? (
        <BentoTile tone="sunken" className="text-center">
          <p className="text-base text-ink-2">No {TIER_LABEL[tier as keyof typeof TIER_LABEL].toLowerCase()} options in this proposal.</p>
          <button type="button" onClick={() => setTier("all")} className="mt-2 text-sm font-semibold text-olive-700 underline-offset-4 hover:underline">
            Show all hotels
          </button>
        </BentoTile>
      ) : map ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
          <div className="lg:col-span-7">
            <StylizedMap route={false} pins={shown.map((o, i) => ({ ...SPOTS[i % SPOTS.length], label: String(i + 1) }))} label={`Map of ${trip.destination.city} with ${shown.length} hotel options`} />
            <p className="mt-2 text-sm text-ink-3">Approximate locations.</p>
          </div>
          <ol className="grid grid-cols-1 content-start gap-2 lg:col-span-5">
            {shown.map((o, i) => (
              <li key={o.id} className="flex items-center gap-3 rounded-md border border-line bg-surface px-3.5 py-3">
                <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-olive-600 text-sm font-semibold text-white">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-medium text-ink">{o.title}</p>
                  <p className="truncate text-sm text-ink-2">{o.subtitle.split("·")[0].trim()} · {formatPrice(o.price, "night")}</p>
                </div>
                {o.state === "approved" && <Stamp tone="olive">Approved</Stamp>}
              </li>
            ))}
            <li>
              <Button variant="secondary" size="sm" onClick={() => setMap(false)} className="mt-1">Approve from the list</Button>
            </li>
          </ol>
        </div>
      ) : (
        <Cards trip={trip} options={shown} all={all} />
      )}
      <p className="text-sm text-ink-3">{`Prices for ${nights} nights, taxes included. Nothing is booked until you send your response.`}</p>
    </div>
  );
}

// ---- TR ----

type Around = "transfer" | "car" | "bikes" | "public";
const AROUND: { value: Around; label: string; kinds: OptionKind[] }[] = [
  { value: "transfer", label: "Transfer", kinds: ["transfer"] },
  { value: "car", label: "Car rental", kinds: ["car"] },
  { value: "bikes", label: "Bikes", kinds: ["bikes"] },
  { value: "public", label: "Public transport", kinds: [] },
];

export function MemberTransport({ trip }: { trip: TripWithDestination }) {
  const all = trip.proposal?.options ?? [];
  // Open on the first category that has options.
  const first = AROUND.find((a) => all.some((o) => a.kinds.includes(o.kind)))?.value ?? "transfer";
  const [cat, setCat] = useState<Around>(first);
  if (!trip.proposal) return <Waiting trip={trip} what="flight and transport options" />;

  const flights = all.filter((o) => o.kind === "flight");
  const around = all.filter((o) => AROUND.find((a) => a.value === cat)!.kinds.includes(o.kind));
  const advisor = trip.advisorName ?? ADVISOR.name;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
      <section aria-labelledby="getting-there" className="grid grid-cols-1 content-start gap-3 lg:col-span-6">
        <TextReveal as="h2" mode="scroll" id="getting-there" className="text-2xl">Getting there</TextReveal>
        <ReadOnlyNote trip={trip} />
        {flights.length ? (
          <Cards trip={trip} options={flights} all={all} />
        ) : (
          <BentoTile tone="sunken">
            <p className="text-base text-ink-2">No flights in this proposal. Ask {advisor} in Messages if you need one.</p>
          </BentoTile>
        )}
      </section>
      <section aria-labelledby="getting-around" className="grid grid-cols-1 content-start gap-3 lg:col-span-6">
        <TextReveal as="h2" mode="scroll" id="getting-around" className="text-2xl">Getting around</TextReveal>
        <div role="group" aria-label="Transport type" className="scrollbar-none -mx-4 -my-1.5 flex gap-2 overflow-x-auto px-4 py-1.5 sm:mx-0 sm:px-0">
          {AROUND.map((a) => {
            const n = all.filter((o) => a.kinds.includes(o.kind)).length;
            return (
              <Chip key={a.value} selected={cat === a.value} onClick={() => setCat(a.value)}>
                {a.label}
                {n > 0 && <span className="tabular opacity-70">{n}</span>}
              </Chip>
            );
          })}
        </div>
        {around.length ? (
          <Cards trip={trip} options={around} all={all} />
        ) : (
          <BentoTile tone="sunken">
            <TileHeader title={cat === "public" ? "Public transport" : "Nothing here yet"} />
            <p className="-mt-2 text-base text-ink-2">
              {cat === "public"
                ? `${trip.destination.city} is easy by public transport. ${advisor} can add passes or a transit card to your proposal.`
                : `This proposal has no ${AROUND.find((a) => a.value === cat)!.label.toLowerCase()}. Ask ${advisor} to add one.`}
            </p>
            <ButtonLink href={`/trips/${trip.id}/messages`} variant="secondary" size="sm" className="mt-4">
              Message {advisor}
            </ButtonLink>
          </BentoTile>
        )}
      </section>
    </div>
  );
}
