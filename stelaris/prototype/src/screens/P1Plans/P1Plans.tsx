"use client";
// P1 · Plans — PROTOTYPE_SPEC §7-F. Free · Member $59.99/mo · Premium $199.99/mo, Member highlighted.
// Paid plans on: [Choose Member] / [Choose Premium] → P2. Off (S11, launch mode): OPENING SOON + [Notify me] → toast;
// Free continues with [Keep planning for free].
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Check } from "lucide-react";
import type { Plan } from "@/lib/types";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import { Button, ButtonLink } from "@/components/Button";
import { Stamp } from "@/components/Stamp";
import { InnerHeader } from "@/components/shell/Headers";
import { useCurrentUser } from "@/services/session";
import { PLANS, plansService } from "@/services/plans";
import { useAction } from "@/services/useQuery";
import { useDemo } from "@/store/demo";
import { useReviewState } from "../_shared/hooks";
import { useBranded, useBrandName } from "@/store/brand";
import { TextReveal } from "@/components/TextReveal";

export function P1Plans() {
  const brandName = useBrandName();
  const branded = useBranded();
  const params = useSearchParams();
  const review = useReviewState();
  const tripId = params.get("trip") ?? undefined;
  const user = useCurrentUser();
  const paidDemo = useDemo((s) => s.paidPlansEnabled);
  const paid = review === "paid-on" ? true : review === "opening-soon" ? false : paidDemo;
  const current: Plan | undefined = user.status === "success" && user.data ? user.data.plan : undefined;
  const notify = useAction(plansService.notifyMe);
  const [notified, setNotified] = useState(false);

  const back = tripId ? `/trips/${tripId}/review` : "/profile";
  const freeHref = tripId ? `/trips/${tripId}/review` : "/";

  const onNotify = async () => {
    if (await notify.run()) {
      setNotified(true);
      toast.success("We'll let you know.");
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <InnerHeader title="Plans" back={back} />
      <div className="max-w-[46rem]">
        <TextReveal as="h2" className="text-[1.75rem] leading-tight text-balance lg:text-4xl">
          {tripId ? `Let ${brandName} handle it` : "Choose how you travel"}
        </TextReveal>
        <TextReveal as="p" variant="block" delay={180} className="mt-2 text-base text-ink-2">
          A real travel team plans, quotes and books your trip. You approve every option before anything is booked.
        </TextReveal>
        {!paid && (
          <p className="mt-4 text-sm text-ink-2" role="status">
            Memberships are opening soon. Tap Notify me and we&rsquo;ll tell you the day they open.
          </p>
        )}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-3 lg:items-stretch">
        {PLANS.map((p) => {
          const highlight = p.id === "member";
          const isCurrent = current === p.id;
          return (
            <section
              key={p.id}
              aria-labelledby={`plan-${p.id}`}
              className={cn(
                "tile-wash tile-wash-auto relative flex flex-col rounded-lg border bg-surface p-6 shadow-card",
                highlight ? "border-olive-600 shadow-lift ring-[3px] ring-olive-100 lg:-my-2 lg:py-8" : "border-line",
                highlight && current === "free" && "order-first lg:order-none",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 id={`plan-${p.id}`} className="text-2xl">{p.name}</h3>
                {isCurrent ? (
                  <Stamp tone="ink">Current plan</Stamp>
                ) : p.id !== "free" && !paid ? (
                  <Stamp tone="sand">Opening soon</Stamp>
                ) : highlight ? (
                  <Stamp tone="olive">Recommended</Stamp>
                ) : null}
              </div>
              <p className="mt-1 min-h-12 text-sm text-ink-2">{p.tagline}</p>
              <p className="mt-5 flex items-baseline gap-1">
                <span className="font-display text-4xl tabular">{p.price === 0 ? "$0" : formatPrice(p.price)}</span>
                <span className="text-sm text-ink-3">{p.price === 0 ? "forever" : "/ month"}</span>
              </p>
              <ul className="mt-5 grid grid-cols-1 gap-2.5 text-sm text-ink">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2.5">
                    <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-olive-600" strokeWidth={2} />
                    {branded(f)}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-6">
                {p.id === "free" ? (
                  isCurrent ? (
                    <ButtonLink href={freeHref} variant="secondary" block>
                      Keep planning for free
                    </ButtonLink>
                  ) : null
                ) : isCurrent ? (
                  <ButtonLink href="/profile/billing" variant="secondary" block>
                    Manage plan
                  </ButtonLink>
                ) : paid ? (
                  <ButtonLink
                    href={`/plans/checkout?plan=${p.id}${tripId ? `&trip=${tripId}` : ""}`}
                    variant={highlight ? "primary" : "secondary"}
                    block
                  >
                    {`Choose ${p.name}`}
                  </ButtonLink>
                ) : (
                  <Button variant={highlight ? "primary" : "secondary"} block onClick={onNotify} loading={notify.pending} disabled={notified}>
                    {notified ? "You're on the list" : "Notify me"}
                  </Button>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <p className="mt-8 text-center text-sm text-ink-3">Prices in USD. Cancel anytime from Profile → Billing.</p>
    </div>
  );
}
