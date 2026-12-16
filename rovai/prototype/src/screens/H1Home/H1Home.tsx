"use client";
// H1 · Home — PROTOTYPE_SPEC §7-B. Bento: Next trip (2×2) · Plan a trip (1×1) · Wallet (1×1) ·
// Alerts (2×1) · Recommended (2×1). Empty state (S1/S9) turns Next trip into “No trips yet”.
// Premium adds “Your agent” (2×1, S5) → M4. While a trip is under way (S6) Next trip becomes “Today” (TodayTile).
import Link from "next/link";
import { ArrowRight, Plus, TriangleAlert } from "lucide-react";
import type { AppNotification, WalletDoc } from "@/lib/types";
import { BentoLink, BentoTile, TileHeader } from "@/components/Layout";
import { ButtonLink } from "@/components/Button";
import { EmptyState, ErrorState, LoadingBlock, Skeleton } from "@/components/Feedback";
import { AdvisoryStamp, Stamp, StatusStamp } from "@/components/Stamp";
import { NotificationRow } from "@/components/NotificationRow";
import { PageTop } from "@/components/shell/Headers";
import { daysBetween, formatDate, formatRange } from "@/lib/format";
import { travelersLabel } from "@/lib/labels";
import { useCurrentUser } from "@/services/session";
import { tripsService, tripBucket, type TripWithDestination } from "@/services/trips";
import { walletService } from "@/services/wallet";
import { notificationsService } from "@/services/notifications";
import { useQuery } from "@/services/useQuery";
import { memberService } from "@/services/member";
import { Avatar } from "@/components/Brand";
import { AGENT } from "@/mocks/people";
import { AgentAvailability, useAgentWeekend } from "../M4Agent/M4Agent";
import { greeting, useNowTime, useReviewState, useToday } from "../_shared/hooks";
import { isTraveling } from "@/lib/travel";
import { AIRPORTS } from "@/mocks/people";
import { TodayTile } from "./TodayTile";
import { RecommendedTile } from "./RecommendedTile";
import { tripDocProblems } from "../_shared/WalletParts";
import { useBranded } from "@/store/brand";
import { Photo } from "@/components/Photo";
import { TextReveal } from "@/components/TextReveal";

export function H1Home() {
  const review = useReviewState();
  const today = useToday();
  const user = useCurrentUser();
  const trips = useQuery("trips", tripsService.list);
  const docs = useQuery("wallet", walletService.list);
  const notes = useQuery("notifications", notificationsService.list);

  const forceLoading = review === "loading";
  const forceEmpty = review === "empty";
  const firstName = user.status === "success" && user.data ? user.data.firstName : "";
  const premium = user.status === "success" && user.data?.plan === "premium";
  const nowTime = useNowTime();
  const me = user.status === "success" ? user.data : null;
  const homeCity = AIRPORTS.find((a) => a.code === me?.homeAirport)?.city ?? "home";
  // Traveling (S6): the trip under way on the demo date. Review states pin day 2 at 11:40, or departure morning.
  const forcedTravel = review === "traveling" || review === "check-in";
  const live = trips.status === "success" && !forceEmpty
    ? forcedTravel
      ? trips.data.find((t) => t.status === "traveling" && t.itinerary.length > 1) ?? trips.data.find((t) => t.itinerary.length > 1)
      : trips.data.find((t) => isTraveling(t, today) && t.itinerary.some((d) => d.date === today))
    : undefined;
  const travelDate = live && forcedTravel ? (review === "check-in" ? live.itinerary[live.itinerary.length - 1].date : live.itinerary[1].date) : today;
  const travelTime = forcedTravel ? (review === "check-in" ? "08:30" : "11:40") : nowTime;
  const hour = Number(travelTime.slice(0, 2));
  // A proposal waiting for the traveler's decision outranks “Plan a trip”: approving is the Member's main job.
  const waiting = trips.status === "success" && !forceEmpty ? trips.data.find((t) => t.status === "ready_for_review" && t.proposal) : undefined;
  const upcomingDestinations =
    trips.status === "success" && !forceEmpty ? trips.data.filter((t) => tripBucket(t, today) !== "past").map((t) => t.destinationId) : [];

  return (
    <>
      <PageTop title={firstName ? `${greeting(hour)}, ${firstName}` : greeting(hour)} />

      <div className="stagger-in grid grid-cols-4 gap-3 lg:grid-cols-12 lg:gap-4">
        {/* Next trip · 2×2 */}
        <div className="col-span-4 lg:col-span-7 lg:row-span-2">
          {forceLoading || trips.status === "loading" ? (
            <NextTripSkeleton />
          ) : trips.status === "error" ? (
            <BentoTile className="h-full">
              <ErrorState body={trips.error} onRetry={trips.retry} />
            </BentoTile>
          ) : live ? (
            <TodayTile trip={live} date={travelDate} time={travelTime} docs={docs.status === "success" ? docs.data : []} homeCity={homeCity} units={me?.settings?.units} />
          ) : (
            <NextTrip trip={forceEmpty ? undefined : pickNextTrip(trips.data, today)} today={today} />
          )}
        </div>

        {/* Needs you · 1×1 olive (a proposal to review), otherwise Plan a trip */}
        {waiting ? (
          <NeedsYouTile trip={waiting} />
        ) : (
          <BentoTile tone="olive" wash="dark" className="col-span-2 flex flex-col justify-between gap-4 lg:col-span-5">
            <div>
              <TextReveal as="h2" mode="scroll" className="text-xl text-white lg:text-2xl">Plan a trip</TextReveal>
              <p className="mt-1 text-sm text-white/80">Swipe what you like. We build the days.</p>
            </div>
            <ButtonLink href="/trips/new/destination?new=1" variant="inverse" size="sm" icon={<Plus aria-hidden className="size-4" strokeWidth={2} />} className="self-start">
              Plan a trip
            </ButtonLink>
          </BentoTile>
        )}

        {/* Wallet · 1×1 */}
        <div className="col-span-2 lg:col-span-5">
          {forceLoading || docs.status === "loading" ? (
            <Skeleton className="h-full min-h-36 rounded-lg" />
          ) : docs.status === "error" ? (
            <BentoTile className="h-full">
              <ErrorState body={docs.error} onRetry={docs.retry} className="py-2" />
            </BentoTile>
          ) : (
            <WalletTile docs={forceEmpty ? [] : docs.data} trips={trips.status === "success" && !forceEmpty ? trips.data : []} today={today} />
          )}
        </div>

        {/* Your agent · 2×1 (Premium) */}
        {premium && <AgentTile />}

        {/* Alerts · 2×1 */}
        <BentoTile className="col-span-4 lg:col-span-5">
          <TileHeader
            title="Alerts"
            action={
              <Link href="/notifications" className="hit-44 rounded-sm text-sm font-semibold text-olive-600 hover:underline">
                See all
              </Link>
            }
          />
          {forceLoading || notes.status === "loading" ? (
            <LoadingBlock label="Loading alerts">
              <Skeleton className="h-12" />
              <Skeleton className="mt-2 h-12" />
            </LoadingBlock>
          ) : notes.status === "error" ? (
            <ErrorState body={notes.error} onRetry={notes.retry} className="py-2" />
          ) : (
            <AlertsList items={forceEmpty ? [] : notes.data.slice(0, 2)} />
          )}
        </BentoTile>

        {/* Recommended · 2×1 */}
        <RecommendedTile wide={premium} exclude={upcomingDestinations} />
      </div>
    </>
  );
}

/** The next upcoming trip; a draft or a trip in planning only if nothing is booked. */
function pickNextTrip(trips: TripWithDestination[], today: string) {
  const live = trips.filter((t) => tripBucket(t, today) !== "past");
  return live.find((t) => tripBucket(t, today) === "upcoming") ?? live[0];
}

function NeedsYouTile({ trip }: { trip: TripWithDestination }) {
  const count = trip.proposal?.options.length ?? 0;
  const advisor = trip.proposal?.advisorName ?? "Your advisor";
  return (
    <BentoTile tone="olive" wash="dark" className="col-span-2 flex flex-col justify-between gap-4 lg:col-span-5">
      <div>
        <Stamp tone="inverse">Needs you</Stamp>
        <h2 className="mt-3 text-xl text-white lg:text-2xl">Your {trip.destination.city} proposal is ready</h2>
        <p className="mt-1 text-sm text-white/80">
          {count} {count === 1 ? "option" : "options"} from {advisor}. Nothing is booked until you approve.
        </p>
      </div>
      <ButtonLink href={`/trips/${trip.id}/proposal`} variant="inverse" size="sm" iconEnd={<ArrowRight aria-hidden className="size-4" strokeWidth={2} />} className="self-start">
        Review proposal
      </ButtonLink>
    </BentoTile>
  );
}

function countdown(start: string, today: string): string {
  const d = daysBetween(today, start);
  if (d <= 0) return "Today";
  if (d === 1) return "Tomorrow";
  return `In ${d} days`;
}

function NextTrip({ trip, today }: { trip?: TripWithDestination; today: string }) {
  if (!trip) {
    return (
      <BentoTile className="flex h-full min-h-72 items-center justify-center">
        <EmptyState
          title="No trips yet. Where to first?"
          body="Pick a place, swipe what you like and we'll build the days."
          illustration="route"
          action={<ButtonLink href="/trips/new/destination?new=1">Plan a trip</ButtonLink>}
        />
      </BentoTile>
    );
  }
  const d = trip.destination;
  return (
    <BentoLink href={`/trips/${trip.id}`} className="group flex h-full flex-col gap-4 p-1.5! lg:p-1.5!">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-md bg-sunken lg:aspect-auto lg:min-h-64 lg:flex-1">
        <Photo src={d.heroPhoto} alt={d.heroAlt} fill loading="eager" fetchPriority="high" sizes="(min-width: 1024px) 55vw, 100vw" className="photo-grade object-cover" />
        <span className="absolute top-3 right-3 rotate-[-3deg] rounded-[9px] bg-surface">
          <Stamp tone="olive">{countdown(trip.startDate, today)}</Stamp>
        </span>
      </div>
      <div className="flex items-end justify-between gap-4 px-3.5 pb-3.5 lg:px-4 lg:pb-4">
        <div className="min-w-0">
          <p className="text-sm text-ink-3">Next trip</p>
          <h2 className="mt-0.5 text-[1.75rem] leading-tight lg:text-3xl">{d.city}</h2>
          <p className="mt-1 text-sm text-ink-2 tabular">
            {formatRange(trip.startDate, trip.endDate)} · {travelersLabel(trip.travelers)}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <StatusStamp status={trip.status} />
            {d.advisoryLevel >= 2 && <AdvisoryStamp level={d.advisoryLevel} long />}
          </div>
        </div>
        <span aria-hidden className="mb-1 flex size-10 shrink-0 items-center justify-center rounded-full border border-line text-ink-2 transition-colors duration-fast group-hover:border-line-strong group-hover:text-olive-700">
          <ArrowRight className="size-[18px]" strokeWidth={1.5} />
        </span>
      </div>
    </BentoLink>
  );
}

function NextTripSkeleton() {
  return (
    <LoadingBlock label="Loading your next trip">
      <div className="tile-wash tile-wash-auto flex h-full flex-col gap-4 rounded-lg border border-line bg-surface p-1.5 shadow-card">
        <Skeleton className="aspect-[16/10] w-full rounded-md lg:aspect-auto lg:h-64" />
        <div className="space-y-2 px-3.5 pb-4">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-56" />
        </div>
      </div>
    </LoadingBlock>
  );
}

function WalletTile({ docs, trips, today }: { docs: WalletDoc[]; trips: TripWithDestination[]; today: string }) {
  const problem = tripDocProblems(docs, trips, today)[0];
  const next = docs
    .filter((d) => d.expiresAt && d.expiresAt >= today)
    .sort((a, b) => a.expiresAt!.localeCompare(b.expiresAt!))[0];
  return (
    <BentoLink href="/wallet" wash="sand" className="flex h-full flex-col justify-between gap-4">
      <div>
        <p className="text-sm text-ink-3">Wallet</p>
        <p className="mt-1 font-display text-4xl leading-none tabular">{docs.length}</p>
        <p className="mt-1 text-sm text-ink-2">{docs.length === 1 ? "document" : "documents"}</p>
      </div>
      <p className="text-sm text-ink-2">
        {docs.length === 0 ? (
          "Add your passport to start."
        ) : problem ? (
          <span className="flex gap-1.5">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" strokeWidth={1.75} />
            <span>
              <span className="font-medium text-ink">{problem.doc.title}</span>{" "}
              {problem.reason === "passport" ? `expires under 6 months after ${problem.trip.destination.city}` : `expires before your ${problem.trip.destination.city} trip ends`}
            </span>
          </span>
        ) : next ? (
          <>
            Next to expire: <span className="font-medium text-ink">{next.title}</span>
            <span className="block text-ink-3 tabular">{formatDate(next.expiresAt!)}</span>
          </>
        ) : (
          "Nothing expiring soon."
        )}
      </p>
    </BentoLink>
  );
}

function AlertsList({ items }: { items: AppNotification[] }) {
  const now = new Date().toISOString();
  if (items.length === 0) return <EmptyState compact title="You're all caught up." illustration={null} />;
  return (
    <div className="-mx-1 divide-y divide-line">
      {items.map((n) => (
        <NotificationRow key={n.id} n={n} now={now} compact />
      ))}
    </div>
  );
}

function AgentTile() {
  const branded = useBranded();
  const weekend = useAgentWeekend();
  const thread = useQuery("agentThread", memberService.agentThread);
  const last = thread.status === "success" ? thread.data.at(-1) : undefined;
  return (
    <BentoTile wash="mist" className="col-span-4 flex flex-col gap-4 lg:col-span-7">
      <div className="flex items-center gap-4">
        <Avatar name={AGENT.fullName} size={56} />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl lg:text-2xl">{AGENT.fullName}</h2>
          <p className="text-sm text-ink-2">
            {branded(AGENT.role)} · {AGENT.hours}
          </p>
        </div>
        <span className="hidden sm:block">
          <AgentAvailability weekend={weekend} />
        </span>
      </div>
      <div className="sm:hidden">
        <AgentAvailability weekend={weekend} />
      </div>
      {last && (
        <p className="rounded-md bg-sunken/70 px-4 py-3 text-sm text-ink-2">
          <span className="line-clamp-2">
            <span className="font-medium text-ink">{last.from === "user" ? "You" : AGENT.name}:</span> {branded(last.body)}
          </span>
        </p>
      )}
      <ButtonLink href="/agent" className="mt-auto self-start" iconEnd={<ArrowRight aria-hidden className="size-4" strokeWidth={1.75} />}>
        Message {AGENT.name}
      </ButtonLink>
    </BentoTile>
  );
}
