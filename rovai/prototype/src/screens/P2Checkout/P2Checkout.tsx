"use client";
// P2 · Checkout (demo) — PROTOTYPE_SPEC §7-F. Banner “Demo checkout — no charge”, plan summary, monthly billing note,
// a card form styled like Stripe Elements, cancellation text. [Start membership] → 1.2 s → “Welcome to Rovai Member”
// → the trip is sent → M1. Forced failure: “Your card was declined.”
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CircleAlert, CreditCard, Lock } from "lucide-react";
import type { Plan } from "@/lib/types";
import { formatPrice, localToday } from "@/lib/format";
import { Button } from "@/components/Button";
import { Banner } from "@/components/Feedback";
import { BentoTile } from "@/components/Layout";
import { Sheet } from "@/components/Overlay";
import { InnerHeader } from "@/components/shell/Headers";
import { MESSAGES, ServiceError } from "@/services/core";
import { memberService } from "@/services/member";
import { PLANS, plansService } from "@/services/plans";
import { useCurrentUser } from "@/services/session";
import { tripsService } from "@/services/trips";
import { useAction, useQuery } from "@/services/useQuery";
import { ADVISOR, AGENT } from "@/mocks/people";
import { useReviewState } from "../_shared/hooks";
import { useBrandName } from "@/store/brand";

type Paid = Exclude<Plan, "free">;

export function P2Checkout() {
  const brandName = useBrandName();
  const router = useRouter();
  const params = useSearchParams();
  const review = useReviewState();
  const planId: Paid = params.get("plan") === "premium" ? "premium" : "member";
  const tripId = params.get("trip") ?? undefined;
  const plan = PLANS.find((p) => p.id === planId)!;
  const user = useCurrentUser();
  const trips = useQuery("trips", tripsService.list);
  const trip = tripId && trips.status === "success" ? trips.data.find((t) => t.id === tripId) : undefined;
  const send = useAction(memberService.sendToRovai);

  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(review === "declined" ? MESSAGES.declined : null);
  const [done, setDone] = useState(review === "success");

  const name = user.status === "success" && user.data ? `${user.data.firstName} ${user.data.lastName}` : "";
  const renews = ordinal(Number(localToday().slice(8, 10)));

  const start = async () => {
    setError(null);
    setPending(true);
    try {
      await plansService.checkout(planId);
      setDone(true);
    } catch (e) {
      // Any forced failure reads as a declined card here (§7-F); offline keeps its own message.
      setError(e instanceof ServiceError && e.code === "offline" ? MESSAGES.offline : MESSAGES.declined);
    } finally {
      setPending(false);
    }
  };

  const onContinue = async () => {
    if (!tripId) return router.push("/");
    if (await send.run(tripId)) router.push(`/trips/${tripId}/status`);
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-0.75rem)] max-w-xl flex-col lg:block lg:min-h-0">
      <InnerHeader title="Checkout" back={tripId ? `/plans?trip=${tripId}` : "/plans"} />

      <Banner tone="info" title="Demo checkout — no charge">
        This is a prototype. The card below is a test card and nothing is sent anywhere.
      </Banner>

      <BentoTile wash="olive" className="mt-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-ink-3">{brandName} {plan.name}</p>
            <h2 className="mt-1 text-2xl">{formatPrice(plan.price, "month")}</h2>
          </div>
          <p className="max-w-[22ch] text-right text-sm text-ink-2">{plan.tagline}</p>
        </div>
        <dl className="mt-5 grid grid-cols-1 gap-2 border-t border-dashed border-line-strong pt-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-2">Due today</dt>
            <dd className="font-medium text-ink tabular">{formatPrice(plan.price)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-2">Billing</dt>
            <dd className="text-ink">Monthly, on the {renews}</dd>
          </div>
          {trip && (
            <div className="flex justify-between gap-4">
              <dt className="text-ink-2">First trip</dt>
              <dd className="text-ink">{trip.destination.city}</dd>
            </div>
          )}
        </dl>
      </BentoTile>

      {/* Card form styled like Stripe Elements: one bordered group. Read-only test values, never a real card. */}
      <section aria-labelledby="pay-title" className="mt-6">
        <h3 id="pay-title" className="font-sans text-base font-semibold">Payment</h3>
        <div className="mt-3 grid grid-cols-1 gap-3">
          <CardField label="Name on card" value={name} />
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-ink-2">Card</legend>
            <div className={`overflow-hidden rounded-sm border bg-surface focus-within:border-olive-500 focus-within:ring-[3px] focus-within:ring-olive-200 ${error ? "border-danger" : "border-line-strong"}`}>
              <div className="flex h-11 items-center gap-3 border-b border-line px-3.5">
                <CreditCard aria-hidden className="size-[18px] shrink-0 text-ink-3" strokeWidth={1.5} />
                <input aria-label="Card number" readOnly value="4242 4242 4242 4242" className="min-w-0 flex-1 bg-transparent font-mono text-base text-ink outline-none" />
                <span className="stamp text-ink-3">Test</span>
              </div>
              <div className="grid grid-cols-3 divide-x divide-line">
                <input aria-label="Expiry" readOnly value="12 / 30" className="h-11 bg-transparent px-3.5 font-mono text-base text-ink outline-none" />
                <input aria-label="CVC" readOnly value="123" className="h-11 bg-transparent px-3.5 font-mono text-base text-ink outline-none" />
                <input aria-label="ZIP code" readOnly value="33131" className="h-11 bg-transparent px-3.5 font-mono text-base text-ink outline-none" />
              </div>
            </div>
            {error ? (
              <p role="alert" className="mt-1.5 flex items-start gap-1.5 text-sm text-danger">
                <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
                {error === MESSAGES.declined ? `${error} Try another card or contact your bank.` : error}
              </p>
            ) : (
              <p className="mt-1.5 text-sm text-ink-3">Stripe&rsquo;s public test card. Use the Demo panel to simulate a decline.</p>
            )}
          </fieldset>
        </div>
        <p className="mt-4 text-sm text-ink-2">
          Cancel anytime from Profile → Billing. You keep {plan.name} until the end of the month you paid for. No refunds for partial months.
        </p>
      </section>

      <div className="sticky bottom-0 z-sticky -mx-4 mt-auto border-t border-line bg-paper/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm lg:static lg:mx-0 lg:mt-8 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
        <Button block onClick={start} loading={pending} icon={<Lock aria-hidden className="size-4" strokeWidth={1.75} />}>
          Start membership · {formatPrice(plan.price, "month")}
        </Button>
      </div>

      <Sheet
        open={done}
        onClose={() => router.push(tripId ? `/trips/${tripId}/review` : "/")}
        title={`Welcome to ${brandName} ${plan.name}`}
        size="sm"
        footer={
          <Button block onClick={onContinue} loading={send.pending}>
            {tripId ? "Send my trip to Laura" : "Go to Home"}
          </Button>
        }
      >
        <p className="text-base text-ink-2">
          {tripId
            ? `${ADVISOR.fullName} will plan your ${trip?.destination.city ?? ""} trip. You'll approve every option before anything is booked.`
            : planId === "premium"
              ? `${AGENT.fullName} is your agent now. Send a message about any trip.`
              : "Send any trip to your advisor from its review screen."}
        </p>
        {planId === "premium" && tripId && <p className="mt-3 text-sm text-ink-3">{AGENT.fullName}, your agent, is also a message away.</p>}
        {send.error && <p role="alert" className="mt-3 text-sm text-danger">{send.error}</p>}
      </Sheet>
    </div>
  );
}

function CardField({ label, value }: { label: string; value: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink-2">{label}</span>
      <input readOnly value={value} className="h-11 w-full rounded-sm border border-line-strong bg-surface px-3.5 text-base text-ink outline-none focus:border-olive-500 focus:ring-[3px] focus:ring-olive-200" />
    </label>
  );
}

function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${s}`;
}
