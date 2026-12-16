"use client";
// W2 · Dates — PROTOTYPE_SPEC §7-C. Range calendar (2 months desktop, 1 mobile), “Flexible dates” toggle
// with a ±3 days stamp, nights counter. Validation: end after start, max 30 nights. [Next: travelers] · (Back).
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Banner } from "@/components/Feedback";
import { Switch } from "@/components/Field";
import { RangeCalendar } from "@/components/RangeCalendar";
import { Stamp } from "@/components/Stamp";
import { addDays, formatRange, formatWeekday, nightsBetween, pluralize } from "@/lib/format";
import { destinationById } from "@/mocks/destinations";
import { useRequireDestination, useWizard, WizardFrame } from "../_shared/Wizard";
import { useReviewState, useToday } from "../_shared/hooks";

const MAX_NIGHTS = 30;

export function W2Dates() {
  const router = useRouter();
  const today = useToday();
  const review = useReviewState();
  const { draft, set } = useWizard();
  const ready = useRequireDestination(draft);

  // Review state “invalid”: a 35-night range so the inline error shows.
  useEffect(() => {
    if (review === "invalid") set({ startDate: addDays(today, 20), endDate: addDays(today, 55) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [review, today]);

  const { startDate: start, endDate: end } = draft;
  const nights = start && end ? nightsBetween(start, end) : 0;
  const error = start && end ? (nights < 1 ? "Your return date must be after your start date." : nights > MAX_NIGHTS ? `Trips can be up to ${MAX_NIGHTS} nights. Pick an earlier return date.` : undefined) : undefined;
  const city = draft.destinationId ? destinationById(draft.destinationId)?.city : undefined;

  if (!ready) return null;
  return (
    <WizardFrame
      step={1}
      title={city ? `When are you going to ${city}?` : "When are you going?"}
      lead="Pick the day you arrive, then the day you leave."
      next={{
        label: "Next: travelers",
        disabled: !start || !end || !!error,
        onClick: () => router.push("/trips/new/travelers"),
        hint:
          start && end && !error ? (
            <span className="tabular">
              {formatRange(start, end)} · <strong className="font-semibold text-ink">{pluralize(nights, "night")}</strong>
            </span>
          ) : start && !end ? (
            "Now pick your return date."
          ) : undefined,
      }}
    >
      <div className="rounded-lg border border-line bg-surface p-4 shadow-card lg:p-6">
        <RangeCalendar start={start} end={end} min={today} onChange={(s, e) => set({ startDate: s, endDate: e })} />
      </div>

      {error && (
        <Banner tone="warning" role="alert" className="mt-4">
          {error}
        </Banner>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg border border-line bg-surface px-4 py-3 shadow-card">
        <div className="min-w-0 flex-1">
          <Switch
            label="Flexible dates"
            description="Your dates can move up to 3 days either way."
            checked={draft.flexibleDates}
            onChange={(v) => set({ flexibleDates: v })}
          />
        </div>
        {draft.flexibleDates && <Stamp>±3 days</Stamp>}
      </div>

      <dl className="mt-4 grid grid-cols-3 divide-x divide-line rounded-lg border border-line bg-surface text-center shadow-card">
        <div className="px-3 py-3">
          <dt className="text-xs text-ink-3">Arrive</dt>
          <dd className="mt-0.5 text-base text-ink tabular">{start ? formatWeekday(start) : "–"}</dd>
        </div>
        <div className="px-3 py-3">
          <dt className="text-xs text-ink-3">Leave</dt>
          <dd className="mt-0.5 text-base text-ink tabular">{end ? formatWeekday(end) : "–"}</dd>
        </div>
        <div className="px-3 py-3">
          <dt className="text-xs text-ink-3">Nights</dt>
          <dd className={error && nights > MAX_NIGHTS ? "mt-0.5 text-base text-warning tabular" : "mt-0.5 text-base text-ink tabular"}>{start && end ? nights : "–"}</dd>
        </div>
      </dl>
    </WizardFrame>
  );
}
