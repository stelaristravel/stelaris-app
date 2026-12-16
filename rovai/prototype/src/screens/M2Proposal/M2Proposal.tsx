"use client";
// M2 · Proposal review — PROTOTYPE_SPEC §7-G. “Your London proposal · from Laura”, option groups (Flight · Hotel ·
// Car · Bikes) with Approve / Request changes, sticky counter “2 approved · 1 change requested · 1 pending”.
// [Send response] when every group has a decision → `changes_requested` or `booking` + toast → M1.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { Option, OptionKind } from "@/lib/types";
import { cn } from "@/lib/cn";
import { formatPrice, formatRange, formatRelative, nightsBetween, pluralize } from "@/lib/format";
import { Button, ButtonLink } from "@/components/Button";
import { Banner, EmptyState, ErrorState, LoadingBlock, Skeleton } from "@/components/Feedback";
import { Sheet } from "@/components/Overlay";
import { InnerHeader } from "@/components/shell/Headers";
import { ADVISOR } from "@/mocks/people";
import { approvedSummary, decisionCounts, groupDecision, memberService, optionTotal } from "@/services/member";
import { tripsService, type TripWithDestination } from "@/services/trips";
import { useAction, useQuery } from "@/services/useQuery";
import { useReviewState, useRouteId } from "../_shared/hooks";
import { GROUP_TITLE, KIND_ICON, OptionCard } from "../_shared/MemberParts";
import { TextReveal } from "@/components/TextReveal";

const ORDER: OptionKind[] = ["flight", "hotel", "car", "transfer", "bikes"];

/** Review state “all-decided”: Paz's case answered (flight + hotel approved, car changes, bikes approved). */
function allDecided(options: Option[]): Option[] {
  return options.map((o) =>
    o.kind === "car"
      ? { ...o, state: "changes_requested", note: "Could it be an automatic SUV? We'll have three bags." }
      : o.kind === "hotel"
        ? { ...o, state: o.id === options.find((x) => x.kind === "hotel")?.id ? "approved" : "pending" }
        : { ...o, state: "approved" },
  );
}

export function M2Proposal() {
  const id = useRouteId();
  const trip = useQuery(`trip:${id}`, () => tripsService.get(id));
  const t = trip.status === "success" ? trip.data : null;
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-0.75rem)] max-w-4xl flex-col lg:block lg:min-h-0">
      <InnerHeader
        title={t ? `Your ${t.destination.city} proposal` : "Proposal"}
        sub={t?.proposal ? `from ${t.proposal.advisorName} · ${formatRange(t.startDate, t.endDate)}` : undefined}
        back={`/trips/${id}/status`}
      />
      {trip.status === "loading" && (
        <LoadingBlock label="Loading proposal">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="mb-4 h-40 rounded-lg" />
          ))}
        </LoadingBlock>
      )}
      {trip.status === "error" && <ErrorState body={trip.error} onRetry={trip.retry} />}
      {t && <Proposal trip={t} />}
    </div>
  );
}

function Proposal({ trip }: { trip: TripWithDestination }) {
  const router = useRouter();
  const review = useReviewState();
  const send = useAction(memberService.sendResponse);
  const [confirming, setConfirming] = useState(false);
  const advisor = trip.proposal?.advisorName ?? trip.advisorName ?? ADVISOR.name;

  if (!trip.proposal)
    return (
      <EmptyState
        illustration="suitcase"
        title={`${advisor} is still working on your proposal.`}
        body="You'll get a notification when it's ready to review."
        action={<ButtonLink href={`/trips/${trip.id}/status`} variant="secondary">See status</ButtonLink>}
      />
    );

  const forced = review === "all-decided";
  const options = forced ? allDecided(trip.proposal.options) : trip.proposal.options;
  const answered = !forced && trip.status !== "ready_for_review";
  const readOnly = forced || answered;
  const nights = nightsBetween(trip.startDate, trip.endDate);
  const c = decisionCounts(options);
  const groups = ORDER.filter((k) => options.some((o) => o.kind === k));
  const sentAt = trip.statusHistory.at(-1)?.at;
  const summary = approvedSummary(options, nights);
  const books = summary.changes.length === 0;

  const onSend = async () => {
    if (forced) {
      setConfirming(false);
      return toast("Preview state: nothing was sent.");
    }
    const status = await send.run(trip.id);
    if (!status) return;
    setConfirming(false);
    toast.success(status === "booking" ? `Approved. ${advisor} is booking your trip.` : `Sent to ${advisor}, who will update the options.`);
    router.push(`/trips/${trip.id}/status`);
  };

  return (
    <>
      <p className="max-w-[60ch] text-base text-ink-2 lg:-mt-3">
        {answered
          ? "Here's what you decided."
          : `Approve what you like. For anything else, tell ${advisor} what to change. Nothing is booked until you send your response.`}
      </p>
      {answered && sentAt && (
        <Banner tone="success" className="mt-4" title={`You sent your response ${formatRelative(sentAt, new Date().toISOString()).toLowerCase()}.`}>
          {trip.status === "changes_requested" ? `${advisor} is updating the options.` : `${advisor} is taking it from here.`}
        </Banner>
      )}

      <div className="stagger-in mt-6 grid grid-cols-1 gap-8 pb-6">
        {groups.map((kind) => {
          const inGroup = options.filter((o) => o.kind === kind);
          const g = groupDecision(options, kind);
          const Icon = KIND_ICON[kind];
          return (
            <section key={kind} aria-labelledby={`group-${kind}`}>
              <div className="mb-3 flex items-center gap-2.5">
                <Icon aria-hidden className="size-5 text-olive-600" strokeWidth={1.5} />
                <TextReveal as="h2" mode="scroll" id={`group-${kind}`} className="text-xl">{GROUP_TITLE[kind]}</TextReveal>
                {inGroup.length > 1 && g.state === "pending" && <span className="text-sm text-ink-3">{inGroup.length} options · choose one</span>}
                {inGroup.length > 1 && g.state === "approved" && <span className="text-sm text-ink-3">You chose {g.option?.title}</span>}
              </div>
              <div className="grid grid-cols-1 gap-3">
                {inGroup.map((o) => (
                  <OptionCard key={o.id} tripId={trip.id} option={o} nights={nights} groupDecided={g.state !== "pending" && g.option?.id !== o.id} readOnly={readOnly} advisor={advisor} travelers={trip.travelers} />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {!answered && (
        <div className="sticky bottom-0 z-sticky -mx-4 mt-auto border-t border-line bg-paper/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm lg:bottom-4 lg:mx-0 lg:rounded-lg lg:border lg:bg-surface/95 lg:px-5 lg:shadow-lift">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="text-sm text-ink-2 tabular" aria-live="polite">
              <p>
                <span className={cn(c.approved > 0 && "font-semibold text-olive-700")}>{c.approved} approved</span>
                {" · "}
                <span className={cn(c.changes > 0 && "font-semibold text-warning")}>{pluralize(c.changes, "change")} requested</span>
                {" · "}
                <span>{c.pending} pending</span>
              </p>
              <p className="mt-0.5">
                Approved so far: <span className="font-semibold text-ink">{formatPrice(summary.total)}</span>
              </p>
            </div>
            <Button onClick={() => setConfirming(true)} disabled={c.pending > 0} className="w-full sm:w-auto">
              {c.pending > 0 ? "Send response" : books ? `Review and book ${c.approved}` : "Review and send"}
            </Button>
          </div>
        </div>
      )}

      <Sheet
        open={confirming}
        onClose={() => setConfirming(false)}
        title={books ? "Book what you approved?" : `Send your response to ${advisor}?`}
        description={
          books
            ? `${advisor} books these for you and confirms each one in your messages. Nothing is charged until ${advisor} has confirmed the payment details with you.`
            : `${advisor} updates what you asked to change. The items you approved are held, not booked, until you approve the new options.`
        }
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => setConfirming(false)}>Keep reviewing</Button>
            <Button onClick={onSend} loading={send.pending}>
              {books ? `Book ${pluralize(summary.approved.length, "item")} · ${formatPrice(summary.total)}` : "Send response"}
            </Button>
          </div>
        }
      >
        {summary.approved.length > 0 && (
          <section aria-labelledby="send-approved">
            <h3 id="send-approved" className="font-sans text-sm font-semibold text-ink">Approved</h3>
            <ul className="mt-2 divide-y divide-line">
              {summary.approved.map((o) => (
                <li key={o.id} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="block text-ink">{o.title}</span>
                    {o.cancellation && <span className="block text-ink-3">{o.cancellation}</span>}
                  </span>
                  <span className="shrink-0 text-ink tabular">{formatPrice(optionTotal(o, nights))}</span>
                </li>
              ))}
              <li className="flex items-baseline justify-between gap-4 py-2.5 text-base font-semibold text-ink">
                <span>Total</span>
                <span className="tabular">{formatPrice(summary.total)}</span>
              </li>
            </ul>
          </section>
        )}
        {summary.changes.length > 0 && (
          <section aria-labelledby="send-changes" className="mt-4">
            <h3 id="send-changes" className="font-sans text-sm font-semibold text-ink">You asked to change</h3>
            <ul className="mt-2 flex flex-col gap-2 text-sm text-ink-2">
              {summary.changes.map((o) => (
                <li key={o.id}>
                  <span className="text-ink">{o.title}</span>
                  {o.note && <span className="block">“{o.note}”</span>}
                </li>
              ))}
            </ul>
          </section>
        )}
        {send.error && <p role="alert" className="mt-3 text-sm text-danger">{send.error}</p>}
      </Sheet>
    </>
  );
}
