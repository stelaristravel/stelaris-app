"use client";
// T2 · Trip hub — PROTOTYPE_SPEC §7-H. Header tile (photo, destination, dates, travelers, status, advisory → AD1),
// tabs Itinerary · Timeline · Bookings · Documents · (Status, members only), overflow ⋯:
// Edit dates · Edit travelers · Duplicate trip · Delete trip (confirm, destructive).
import Link from "next/link";
import { useId, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { BedDouble, CalendarDays, CarFront, Copy, FileText, IdCard, MapPinned, MoreHorizontal, Plane, Plus, Trash2, Users } from "lucide-react";
import type { Selection, WalletDoc } from "@/lib/types";
import { Button, ButtonLink, IconButton } from "@/components/Button";
import { Chip, Tabs, tabPanelProps } from "@/components/Controls";
import { Banner, EmptyState, ErrorState, LoadingBlock, Skeleton } from "@/components/Feedback";
import { BentoTile, ListRow, RowList, TileHeader } from "@/components/Layout";
import { ConfirmDialog, Sheet } from "@/components/Overlay";
import { AdvisoryStamp, Stamp, StatusStamp } from "@/components/Stamp";
import { AdvisorySheet } from "@/components/AdvisorySheet";
import { PartnerLink } from "@/components/PartnerLink";
import { RangeCalendar } from "@/components/RangeCalendar";
import { NumberStepper } from "@/components/Controls";
import { InnerHeader } from "@/components/shell/Headers";
import { formatDate, formatRange, formatTime, formatWeekday, nightsBetween, pluralize } from "@/lib/format";
import { agesAfterToggle, agesError, fitAges, missingAges } from "@/lib/ages";
import { travelersLabel } from "@/lib/labels";
import { expediaHotels, googleFlights, googleHotels, skyscanner } from "@/lib/linkBuilders";
import { useCurrentUser } from "@/services/session";
import { tripsService, type TripWithDestination } from "@/services/trips";
import { walletService } from "@/services/wallet";
import { useAction, useQuery } from "@/services/useQuery";
import { TripTimeline, TimelineSkeleton } from "../TLTimeline/TLTimeline";
import { StatusPanel } from "../M1Status/M1Status";
import { DepartureAirport, useDeparture } from "../_shared/DepartureAirport";
import { useReviewState, useRouteId, useToday } from "../_shared/hooks";
import { ME, foldersOf, travelsOn } from "@/lib/people";
import { usePeople } from "../_shared/people";
import { HotelName } from "../_shared/MemberParts";
import { ChildAgeFields, childAgeId, pickedChildren } from "../_shared/ChildAges";
import { problemSentence, tripDocProblems } from "../_shared/WalletParts";
import { Photo } from "@/components/Photo";

type Tab = "itinerary" | "timeline" | "bookings" | "documents" | "status";

export function T2TripHub() {
  const id = useRouteId();
  const trip = useQuery(`trip:${id}`, () => tripsService.get(id));
  return (
    <>
      <InnerHeader title={trip.status === "success" ? trip.data.destination.city : "Trip"} back="/trips" action={trip.status === "success" ? <TripMenu trip={trip.data} /> : undefined} />
      {trip.status === "loading" && <HubSkeleton />}
      {trip.status === "error" && <ErrorState body={trip.error} onRetry={trip.retry} secondary={<ButtonLink href="/trips" variant="ghost">Back to trips</ButtonLink>} />}
      {trip.status === "success" && <Hub trip={trip.data} />}
    </>
  );
}

function Hub({ trip }: { trip: TripWithDestination }) {
  const router = useRouter();
  const params = useSearchParams();
  const review = useReviewState();
  const [advisory, setAdvisory] = useState(false);
  const member = trip.mode === "rovai";
  // Member trips that are still being planned open on Status (where the proposal and Laura's updates live),
  // and Status comes first so it is never the tab cut off at the edge on a phone.
  const inPlanning = member && !["planned", "traveling", "completed"].includes(trip.status);
  const tabs: { value: Tab; label: string }[] = [
    ...(inPlanning ? [{ value: "status" as Tab, label: "Status" }] : []),
    { value: "itinerary", label: "Itinerary" },
    { value: "timeline", label: "Timeline" },
    { value: "bookings", label: "Bookings" },
    { value: "documents", label: "Documents" },
    ...(member && !inPlanning ? [{ value: "status" as Tab, label: "Status" }] : []),
  ];
  const wanted = (params.get("tab") ?? review) as Tab | null;
  const tab: Tab = wanted && tabs.some((t) => t.value === wanted) ? wanted : inPlanning ? "status" : "itinerary";
  const tabsId = useId();
  const d = trip.destination;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
      {/* Header tile */}
      <BentoTile className="p-1.5! lg:col-span-12 lg:p-1.5!">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
          <div className="relative aspect-[16/9] overflow-hidden rounded-md bg-sunken lg:col-span-5 lg:aspect-auto lg:min-h-56">
            <Photo src={d.heroPhoto} alt={d.heroAlt} fill loading="eager" fetchPriority="high" sizes="(min-width: 1024px) 40vw, 100vw" className="photo-grade object-cover" />
          </div>
          <div className="flex flex-col justify-center px-3.5 pb-4 lg:col-span-7 lg:px-4 lg:py-5">
            <p className="text-sm text-ink-3">{d.country}</p>
            <p className="mt-0.5 font-display text-3xl leading-tight font-[450] tracking-[-0.02em] text-balance [font-variation-settings:'SOFT'_50,'WONK'_0] lg:text-4xl">{d.city}</p>
            <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-2">
              <div className="flex items-center gap-1.5">
                <dt><CalendarDays aria-label="Dates" className="size-4 text-ink-3" strokeWidth={1.5} /></dt>
                <dd className="tabular">
                  {formatRange(trip.startDate, trip.endDate)} · {pluralize(nightsBetween(trip.startDate, trip.endDate), "night")}
                  {trip.flexibleDates && " · ±3 days"}
                </dd>
              </div>
              <div className="flex items-center gap-1.5">
                <dt><Users aria-label="Travelers" className="size-4 text-ink-3" strokeWidth={1.5} /></dt>
                <dd>{travelersLabel(trip.travelers)}</dd>
              </div>
            </dl>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <StatusStamp status={trip.status} />
              {d.advisoryLevel >= 2 && (
                <button type="button" onClick={() => setAdvisory(true)} className="hit-44 rounded-[9px]" aria-label={`Travel advisory: level ${d.advisoryLevel}. Open details`}>
                  <AdvisoryStamp level={d.advisoryLevel} long />
                </button>
              )}
            </div>
          </div>
        </div>
      </BentoTile>

      {trip.status === "draft" && <DraftBanner trip={trip} />}
      {trip.status === "ready_for_review" && trip.proposal && (
        <Banner
          tone="info"
          className="lg:col-span-12"
          title={`Your proposal from ${trip.proposal.advisorName} is ready`}
          action={<ButtonLink href={`/trips/${trip.id}/proposal`} size="sm">Review proposal</ButtonLink>}
        >
          {trip.proposal.options.length} options to approve or change. Nothing is booked until you send your response.
        </Banner>
      )}

      <div className="lg:col-span-12">
        <Tabs
          idBase={tabsId}
          label="Trip sections"
          value={tab}
          onChange={(t) => router.replace(`/trips/${trip.id}?tab=${t}`, { scroll: false })}
          tabs={tabs}
          className="mb-5"
        />
        <div {...tabPanelProps(tabsId, tab)}>
          {tab === "itinerary" && <ItineraryTab trip={trip} />}
          {tab === "timeline" && <TripTimeline trip={trip} />}
          {tab === "bookings" && <BookingsTab trip={trip} />}
          {tab === "documents" && <DocumentsTab trip={trip} />}
          {tab === "status" && <StatusPanel trip={trip} />}
        </div>
      </div>

      <AdvisorySheet destinationId={trip.destinationId} open={advisory} onClose={() => setAdvisory(false)} />
    </div>
  );
}

/** Where a draft picks up: swipe → itinerary → review. */
function DraftBanner({ trip }: { trip: TripWithDestination }) {
  const next =
    trip.likedActivityIds.length < 3
      ? { href: `/trips/${trip.id}/swipe`, label: "Swipe activities" }
      : trip.itinerary.length === 0
        ? { href: `/trips/${trip.id}/running`, label: "Run itinerary" }
        : { href: `/trips/${trip.id}/review`, label: "Review & save" };
  return (
    <Banner tone="info" className="lg:col-span-12" title="This trip is a draft" action={<ButtonLink href={next.href} size="sm">{next.label}</ButtonLink>}>
      Pick up where you left off.
    </Banner>
  );
}

function ItineraryTab({ trip }: { trip: TripWithDestination }) {
  if (trip.itinerary.length === 0)
    return (
      <EmptyState
        title="No itinerary yet."
        body="Swipe what you'd enjoy in this city and we'll organize it by day."
        illustration="map"
        action={<ButtonLink href={`/trips/${trip.id}/swipe`}>Swipe activities</ButtonLink>}
      />
    );
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-8">
        {trip.itinerary.map((day, i) => {
          const acts = day.items.filter((x) => x.kind === "activity");
          return (
            <li key={day.date}>
              <Link href={`/trips/${trip.id}/itinerary#day-${i + 1}`} className="tile-wash tile-wash-auto block h-full rounded-lg border border-line bg-surface p-4 shadow-card lift active:scale-[.98]">
                <p className="text-sm text-ink-3">Day {i + 1}</p>
                <p className="font-display text-xl">{formatWeekday(day.date)}</p>
                <ul className="mt-2 space-y-1 text-sm text-ink-2">
                  {(acts.length ? acts : day.items).slice(0, 3).map((it) => (
                    <li key={it.id} className="flex gap-2">
                      <span className="w-16 shrink-0 text-ink-3 tabular">{formatTime(it.time)}</span>
                      <span className="truncate">{it.title}</span>
                    </li>
                  ))}
                </ul>
              </Link>
            </li>
          );
        })}
      </ol>
      <BentoTile tone="sunken" wash="olive" className="flex flex-col gap-3 self-start lg:col-span-4">
        <p className="text-base text-ink-2">
          {pluralize(trip.itinerary.length, "day")} · {pluralize(trip.itinerary.reduce((n, d) => n + d.items.filter((x) => x.kind === "activity").length, 0), "activity", "activities")}
        </p>
        <ButtonLink href={`/trips/${trip.id}/itinerary`}>Open itinerary</ButtonLink>
        <ButtonLink href={`/trips/${trip.id}/itinerary?view=map`} variant="secondary" icon={<MapPinned aria-hidden className="size-[18px]" strokeWidth={1.5} />}>
          View on map
        </ButtonLink>
      </BentoTile>
    </div>
  );
}

const SELECTION_ICON = { flight: Plane, hotel: BedDouble, car: CarFront, transfer: CarFront, bikes: CarFront, public: CarFront } as const;

function SelectionRow({ s }: { s: Selection }) {
  const Icon = SELECTION_ICON[s.kind];
  return (
    <ListRow
      icon={<Icon strokeWidth={1.5} />}
      title={s.kind === "hotel" ? <HotelName hotel={s} /> : s.title}
      subtitle={s.subtitle ?? [s.date && formatDate(s.date), s.time && formatTime(s.time), s.place].filter(Boolean).join(" · ")}
      meta={
        s.confirmation ? (
          <span className="text-xs text-ink-3">
            Confirmation <span className="font-mono text-sm text-ink">{s.confirmation}</span>
          </span>
        ) : (
          <Stamp tone="ink">Not booked</Stamp>
        )
      }
    />
  );
}

function BookingsTab({ trip }: { trip: TripWithDestination }) {
  const user = useCurrentUser();
  const airports = (user.status === "success" && user.data?.homeAirports) || [];
  const [home, setHome] = useDeparture(airports);
  const free = user.status === "success" && user.data?.plan === "free";
  const items = [...(trip.hotel ? [trip.hotel] : []), ...trip.transport];
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <BentoTile className="lg:col-span-7">
        <TileHeader title="Hotel & transport" />
        {items.length === 0 ? (
          <EmptyState compact title="Nothing booked yet." body="Add a confirmation and we'll keep it here and in your Wallet." illustration={null} action={<ButtonLink href={`/wallet/add?trip=${trip.id}`} variant="secondary">Add booking</ButtonLink>} />
        ) : (
          <RowList className="-mx-1">{items.map((s) => <SelectionRow key={s.id} s={s} />)}</RowList>
        )}
      </BentoTile>
      {free && (
        <BentoTile wash="mist" className="lg:col-span-5">
          <TileHeader title="Book on partner sites" />
          <p className="-mt-2 mb-4 text-sm text-ink-3">You&rsquo;ll book on their site. Searches are pre-filled with your dates and travelers.</p>
          <div className="grid grid-cols-2 gap-2">
            <PartnerLink href={googleHotels(trip)} label="Google Hotels" />
            <PartnerLink href={expediaHotels(trip)} label="Expedia" />
            {home ? (
              <>
                <DepartureAirport airports={airports} value={home} onChange={setHome} className="col-span-2 mt-2" />
                <PartnerLink href={googleFlights(trip, home)} label="Google Flights" />
                <PartnerLink href={skyscanner(trip, home)} label="Skyscanner" />
              </>
            ) : (
              <Link href="/profile/personal" className="col-span-2 rounded-md bg-sunken px-3 py-2.5 text-sm text-ink-2 hover:text-ink">
                Add your airports to search flights.
              </Link>
            )}
          </div>
        </BentoTile>
      )}
    </div>
  );
}

const DOC_ICON: Partial<Record<WalletDoc["type"], typeof FileText>> = { passport: IdCard, visa: IdCard, id: IdCard, boarding_pass: Plane, booking: BedDouble };

function DocumentsTab({ trip }: { trip: TripWithDestination }) {
  const docs = useQuery("wallet", walletService.list);
  const today = useToday();
  const people = usePeople();
  if (docs.status === "loading")
    return (
      <LoadingBlock label="Loading documents">
        <Skeleton className="h-16" />
        <Skeleton className="mt-2 h-16" />
      </LoadingBlock>
    );
  if (docs.status === "error") return <ErrorState body={docs.error} onRetry={docs.retry} />;
  const linked = docs.data.filter((d) => d.tripId === trip.id);
  const ids = docs.data.filter((d) => d.type === "passport" && !d.tripId && travelsOn(d, trip, people));
  const problems = tripDocProblems(docs.data, [trip], today, people);
  return (
    <BentoTile>
      {problems.length > 0 && (
        <Banner tone="warning" className="mb-4" title={problems.length === 1 ? "A document needs attention for this trip" : `${problems.length} documents need attention for this trip`}>
          <ul className="mt-1 flex flex-col gap-1.5">
            {problems.map((p) => (
              <li key={p.doc.id}>
                {problemSentence(p, people)}{" "}
                <Link href={`/wallet/${p.doc.id}`} className="font-semibold whitespace-nowrap text-olive-700 underline underline-offset-4">
                  View
                </Link>
              </li>
            ))}
          </ul>
        </Banner>
      )}
      <TileHeader title="Documents for this trip" action={<ButtonLink href={`/wallet/add?trip=${trip.id}`} size="sm" variant="secondary" icon={<Plus aria-hidden className="size-4" strokeWidth={1.75} />}>Add document</ButtonLink>} />
      {linked.length === 0 && ids.length === 0 ? (
        <EmptyState compact title="No documents yet." body="Add your passport and bookings. We'll keep them with this trip." illustration="passport" />
      ) : (
        <div className="grid grid-cols-1 gap-5">
          {foldersOf([...ids, ...linked], people)
            .filter((f) => f.docs.length > 0)
            .map((f) => (
              <section key={f.key} aria-label={`${f.name}'s documents`}>
                <h3 className="font-sans text-sm font-semibold text-ink-2">{f.name}{f.key === ME && " (you)"}</h3>
              <RowList className="-mx-1">
                {f.docs.map((d) => {
                  const Icon = DOC_ICON[d.type] ?? FileText;
                  return (
                    <ListRow
                      key={d.id}
                      href={`/wallet/${d.id}`}
                      icon={<Icon strokeWidth={1.5} />}
                      title={d.title}
                      subtitle={[d.holder !== f.name && d.holder, d.expiresAt && `Expires ${formatDate(d.expiresAt)}`].filter(Boolean).join(" · ")}
                      meta={<span className="font-mono text-sm text-ink-2">{d.number}</span>}
                    />
                  );
                })}
              </RowList>
              </section>
            ))}
        </div>
      )}
    </BentoTile>
  );
}

// ---- Overflow menu ⋯ ----

function TripMenu({ trip }: { trip: TripWithDestination }) {
  const router = useRouter();
  const [open, setOpen] = useState<null | "menu" | "dates" | "travelers" | "delete">(null);
  const duplicate = useAction(tripsService.duplicate);
  const remove = useAction(tripsService.remove);

  const onDuplicate = async () => {
    const copy = await duplicate.run(trip.id);
    setOpen(null);
    if (copy) {
      toast.success("Trip duplicated. The copy is a draft.");
      router.push(`/trips/${copy}`);
    } else toast.error("We couldn't duplicate the trip. Try again.");
  };
  const onDelete = async () => {
    const ok = await remove.run(trip.id);
    if (ok) {
      setOpen(null);
      toast.success(`${trip.destination.city} trip deleted.`);
      router.push("/trips");
    }
  };

  return (
    <>
      <IconButton label="Trip options" onClick={() => setOpen("menu")}>
        <MoreHorizontal className="size-[22px]" strokeWidth={1.5} />
      </IconButton>
      <Sheet open={open === "menu"} onClose={() => setOpen(null)} title="Trip options" size="sm">
        <RowList className="-mx-1">
          <ListRow icon={<CalendarDays strokeWidth={1.5} />} title="Edit dates" onClick={() => setOpen("dates")} />
          <ListRow icon={<Users strokeWidth={1.5} />} title="Edit travelers" onClick={() => setOpen("travelers")} />
          <ListRow icon={<Copy strokeWidth={1.5} />} title={duplicate.pending ? "Duplicating…" : "Duplicate trip"} onClick={onDuplicate} />
        </RowList>
        <Button variant="destructive" block className="mt-4" icon={<Trash2 aria-hidden className="size-[18px]" strokeWidth={1.5} />} onClick={() => setOpen("delete")}>
          Delete trip
        </Button>
      </Sheet>
      <EditDatesSheet trip={trip} open={open === "dates"} onClose={() => setOpen(null)} />
      <EditTravelersSheet trip={trip} open={open === "travelers"} onClose={() => setOpen(null)} />
      <ConfirmDialog
        open={open === "delete"}
        onClose={() => setOpen(null)}
        onConfirm={onDelete}
        loading={remove.pending}
        destructive
        title={`Delete your ${trip.destination.city} trip?`}
        body={remove.error ?? "Its itinerary is deleted. Documents stay in your Wallet."}
        confirmLabel="Delete trip"
      />
    </>
  );
}

function EditDatesSheet({ trip, open, onClose }: { trip: TripWithDestination; open: boolean; onClose: () => void }) {
  const today = useToday();
  const [range, setRange] = useState<{ start?: string; end?: string }>({ start: trip.startDate, end: trip.endDate });
  const save = useAction(tripsService.changeDates);
  const nights = range.start && range.end ? nightsBetween(range.start, range.end) : 0;
  const tooLong = nights > 30;
  const changed = range.start !== trip.startDate || range.end !== trip.endDate;
  const rebuilds = trip.itinerary.length > 0 && changed;
  const submit = async () => {
    if (!range.start || !range.end || tooLong) return;
    const before = { start: trip.startDate, end: trip.endDate, itinerary: trip.itinerary };
    const ok = await save.run(trip.id, range.start, range.end);
    if (ok) {
      if (rebuilds)
        toast.success("Dates updated. We rebuilt your itinerary.", {
          action: {
            label: "Undo",
            onClick: async () => {
              await tripsService.changeDates(trip.id, before.start, before.end).catch(() => null);
              await tripsService.restoreItinerary(trip.id, before.itinerary).catch(() => null);
              toast.success("Dates and itinerary restored.");
            },
          },
        });
      else toast.success("Dates updated.");
      onClose();
    }
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Edit dates"
      size="lg"
      footer={
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-ink-2 tabular" aria-live="polite">
            {range.start && range.end ? `${formatRange(range.start, range.end)} · ${pluralize(nights, "night")}` : "Choose your return date"}
          </p>
          <Button onClick={submit} loading={save.pending} disabled={!range.end || tooLong}>Save dates</Button>
        </div>
      }
    >
      {tooLong && <Banner tone="warning" className="mb-4">Trips can be up to 30 nights.</Banner>}
      {rebuilds && !tooLong && (
        <Banner tone="info" className="mb-4" title="We'll rebuild your itinerary for the new dates.">
          Changes you made to days and times will be replaced. You can undo right after saving.
        </Banner>
      )}
      {save.error && <Banner tone="danger" className="mb-4" role="alert">{save.error}</Banner>}
      <RangeCalendar start={range.start} end={range.end} min={today} onChange={(start, end) => setRange({ start, end })} />
    </Sheet>
  );
}

function EditTravelersSheet({ trip, open, onClose }: { trip: TripWithDestination; open: boolean; onClose: () => void }) {
  const user = useCurrentUser();
  const today = useToday();
  const [t, setT] = useState(trip.travelers);
  const save = useAction(tripsService.update);
  const companions = user.status === "success" && user.data ? user.data.companions : [];
  const toggle = (id: string) => {
    const companionIds = t.companionIds.includes(id) ? t.companionIds.filter((x) => x !== id) : [...t.companionIds, id];
    const childIds = (ids: string[]) => pickedChildren(companions, ids, today).map((c) => c.id);
    // Same rule as the wizard: a companion under 18 who's picked is counted as a child, so they get an age field.
    const children = Math.max(t.children, childIds(companionIds).length);
    setT({ ...t, companionIds, children, childAges: agesAfterToggle(t.childAges, childIds(t.companionIds), childIds(companionIds), children) });
  };
  const [showErrors, setShowErrors] = useState(false);
  const missing = missingAges(t.childAges, t.children);
  const problem = showErrors ? agesError(missing.length) : null;
  const submit = async () => {
    if (missing.length > 0) {
      setShowErrors(true);
      document.getElementById(childAgeId("t2", missing[0]))?.focus();
      return;
    }
    if (await save.run(trip.id, { travelers: t })) {
      toast.success("Travelers updated.");
      onClose();
    }
  };
  return (
    <Sheet open={open} onClose={onClose} title="Edit travelers" size="sm" footer={<Button block onClick={submit} loading={save.pending}>Save travelers</Button>}>
      <NumberStepper label="Adults" value={t.adults} min={1} onChange={(adults) => setT({ ...t, adults })} />
      <NumberStepper label="Children" hint="Under 18" value={t.children} onChange={(children) => setT({ ...t, children, childAges: fitAges(t.childAges, children) })} />
      {t.children > 0 && (
        <div className="mt-3">
          <ChildAgeFields idPrefix="t2" childCount={t.children} ages={t.childAges} picked={pickedChildren(companions, t.companionIds, today)} showErrors={showErrors} onChange={(childAges) => setT({ ...t, childAges })} />
        </div>
      )}
      {companions.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-sm font-medium text-ink-2">Traveling with</p>
          <div className="flex flex-wrap gap-2">
            {companions.map((c) => (
              <Chip
                key={c.id}
                selected={t.companionIds.includes(c.id)}
                onClick={() => toggle(c.id)}
              >
                {c.name}
              </Chip>
            ))}
          </div>
        </div>
      )}
      {(problem ?? save.error) && <Banner tone="danger" className="mt-4" role="alert">{problem ?? save.error}</Banner>}
    </Sheet>
  );
}

function HubSkeleton() {
  return (
    <LoadingBlock label="Loading your trip">
      <div className="grid grid-cols-1 gap-4 rounded-lg border border-line bg-surface p-1.5 shadow-card lg:grid-cols-12">
        <Skeleton className="aspect-[16/9] rounded-md lg:col-span-5 lg:aspect-auto lg:h-56" />
        <div className="space-y-3 px-3.5 pb-4 lg:col-span-7 lg:py-6">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
      <div className="mt-6"><TimelineSkeleton label="Loading your trip" /></div>
    </LoadingBlock>
  );
}
