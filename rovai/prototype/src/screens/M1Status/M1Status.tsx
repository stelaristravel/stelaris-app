"use client";
// M1 · Request status — PROTOTYPE_SPEC §7-G. Vertical timeline on the dashed route line, done steps in olive, the
// current step with “Last update 2h ago” and the advisor's name and avatar. [Review proposal] when
// `ready_for_review` → M2 · [Message your advisor] → M3. Also embedded as the trip hub's Status tab.
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, FileCheck2 } from "lucide-react";
import type { Trip } from "@/lib/types";
import { cn } from "@/lib/cn";
import { formatRange, formatRelative } from "@/lib/format";
import { ButtonLink } from "@/components/Button";
import { EmptyState, ErrorState, LoadingBlock, Skeleton } from "@/components/Feedback";
import { BentoTile, TileHeader } from "@/components/Layout";
import { InnerHeader } from "@/components/shell/Headers";
import { ADVISOR } from "@/mocks/people";
import { tripsService, type TripWithDestination } from "@/services/trips";
import { useQuery } from "@/services/useQuery";
import { useReviewState, useRouteId } from "../_shared/hooks";
import { AdvisorCard, StatusTimeline } from "../_shared/MemberParts";
import { useBrandName, useBranded } from "@/store/brand";
import { TextReveal } from "@/components/TextReveal";

export function M1Status() {
  const id = useRouteId();
  const review = useReviewState();
  const [twoHoursAgo] = useState(() => new Date(Date.now() - 2 * 3_600_000).toISOString());
  const trip = useQuery(`trip:${id}`, () => tripsService.get(id));
  const t = trip.status === "success" ? trip.data : null;
  // Review state “ready-for-review” renders the proposal step on any member trip.
  const shown: TripWithDestination | null =
    t && review === "ready-for-review" && t.status !== "ready_for_review"
      ? { ...t, mode: "rovai", status: "ready_for_review", statusHistory: [...t.statusHistory, { status: "ready_for_review", at: twoHoursAgo }] }
      : t;

  return (
    <div className="mx-auto max-w-5xl">
      <InnerHeader title="Your request" sub={shown ? `${shown.destination.city} · ${formatRange(shown.startDate, shown.endDate)}` : undefined} back={`/trips/${id}`} />
      {trip.status === "loading" && (
        <LoadingBlock label="Loading status">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Skeleton className="h-96 rounded-lg lg:col-span-7" />
            <Skeleton className="h-56 rounded-lg lg:col-span-5" />
          </div>
        </LoadingBlock>
      )}
      {trip.status === "error" && <ErrorState body={trip.error} onRetry={trip.retry} />}
      {shown && <StatusPanel trip={shown} />}
    </div>
  );
}

/** Timeline + advisor + actions. Shared with the trip hub's Status tab. */
export function StatusPanel({ trip }: { trip: Trip }) {
  const branded = useBranded();
  const brandName = useBrandName();
  if (trip.mode !== "rovai")
    return (
      <BentoTile>
        <EmptyState
          compact
          illustration="suitcase"
          title="You're planning this trip yourself."
          body={`Want a real team to plan, quote and book it? Send it to ${brandName} from the review step.`}
          action={<ButtonLink href={`/trips/${trip.id}/review`} variant="secondary">Review trip</ButtonLink>}
        />
      </BentoTile>
    );

  const now = new Date().toISOString();
  const lastAdvisorMsg = [...trip.messages].reverse().find((m) => m.from === "advisor");
  const lastUpdate = trip.statusHistory.at(-1)?.at;
  const advisorFull = trip.advisorName === ADVISOR.name || !trip.advisorName ? ADVISOR.fullName : trip.advisorName;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
      <BentoTile className="lg:col-span-7">
        <TileHeader title="Where your trip is" />
        <StatusTimeline trip={trip} />
      </BentoTile>

      <div className={cn("grid grid-cols-1 content-start gap-4 lg:col-span-5 lg:gap-6", trip.status === "ready_for_review" && "order-first lg:order-none")}>
        {trip.status === "ready_for_review" && (
          <BentoTile tone="olive" wash="dark">
            <TextReveal as="h2" mode="scroll" className="text-2xl text-white">Your proposal is ready</TextReveal>
            <p className="mt-1 text-sm text-white/80">Approve what you like and tell {trip.advisorName ?? ADVISOR.name} what to change.</p>
            <ButtonLink href={`/trips/${trip.id}/proposal`} variant="inverse" className="mt-4" iconEnd={<ArrowRight aria-hidden className="size-4" strokeWidth={1.75} />}>
              Review proposal
            </ButtonLink>
          </BentoTile>
        )}
        {trip.proposal && (trip.status === "changes_requested" || trip.status === "booking") && (
          <BentoTile tone="sunken" className="flex items-center justify-between gap-3">
            <p className="text-sm text-ink-2">
              {trip.status === "changes_requested" ? `${trip.advisorName ?? ADVISOR.name} is updating the options you asked about.` : "You approved the proposal. Booking is in progress."}
            </p>
            <Link href={`/trips/${trip.id}/proposal`} className="shrink-0 text-sm font-semibold text-olive-700 underline-offset-4 hover:underline">
              See your response
            </Link>
          </BentoTile>
        )}
        {(trip.status === "confirmed" || trip.status === "traveling") && (
          <BentoTile>
            <div className="flex items-start gap-3">
              <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-olive-100 text-olive-700">
                <FileCheck2 className="size-[18px]" strokeWidth={1.5} />
              </span>
              <div>
                <h2 className="font-sans text-base font-semibold">Everything is booked</h2>
                <p className="mt-0.5 text-sm text-ink-2">Your confirmations are in your Wallet, marked “Added by {brandName}”.</p>
                <Link href="/wallet?tab=bookings" className="mt-2 inline-block text-sm font-semibold text-olive-700 underline-offset-4 hover:underline">
                  Open Wallet
                </Link>
              </div>
            </div>
          </BentoTile>
        )}
        <BentoTile>
          <AdvisorCard name={advisorFull} meta={lastUpdate ? `Last update ${formatRelative(lastUpdate, now).toLowerCase()}` : undefined} />
          {lastAdvisorMsg && (
            <Link href={`/trips/${trip.id}/messages`} className="mt-4 block rounded-md bg-sunken/70 px-4 py-3 text-sm text-ink-2 transition-colors duration-fast hover:bg-sunken">
              <span className="line-clamp-3">“{branded(lastAdvisorMsg.body)}”</span>
              <span className="mt-1 block text-xs text-ink-3">{formatRelative(lastAdvisorMsg.at, now)}</span>
            </Link>
          )}
          <ButtonLink href={`/trips/${trip.id}/messages`} variant="secondary" block className="mt-4">
            Message your advisor
          </ButtonLink>
        </BentoTile>
      </div>
    </div>
  );
}
