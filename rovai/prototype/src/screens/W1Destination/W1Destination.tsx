"use client";
// W1 · Destination — PROTOTYPE_SPEC §7-C. Search (mock autocomplete, “No results”), Popular destinations grid,
// advisory tile for level ≥ 2 (S7: informational, never blocks) → AD1. [Next: dates] once one is chosen.
// `?new=1` starts a fresh draft; `&d=<id>` pre-picks a destination (Home › Recommended).
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Search } from "lucide-react";
import type { Destination } from "@/lib/types";
import { cn } from "@/lib/cn";
import { AdvisorySheet } from "@/components/AdvisorySheet";
import { withAdvisory } from "@/services/advisories";
import { Button } from "@/components/Button";
import { Input } from "@/components/Field";
import { ErrorState, Skeleton } from "@/components/Feedback";
import { AdvisoryStamp } from "@/components/Stamp";
import { destinationById } from "@/mocks/destinations";
import { catalogService } from "@/services/catalog";
import { wizardService } from "@/services/wizard";
import { useQuery } from "@/services/useQuery";
import { useWizard, WizardFrame } from "../_shared/Wizard";
import { useReviewState } from "../_shared/hooks";
import { Photo } from "@/components/Photo";

export function W1Destination() {
  const router = useRouter();
  const params = useSearchParams();
  const review = useReviewState();
  const { draft, set } = useWizard();
  const [q, setQ] = useState(review === "no-results" ? "Atlantis" : "");
  const [advisory, setAdvisory] = useState(false);

  // Fresh start from Home / Trips: reset the draft once, then drop the params from the URL.
  const isNew = params.get("new") === "1";
  const preset = params.get("d") ?? undefined;
  useEffect(() => {
    if (!isNew) return;
    wizardService.start(preset && destinationById(preset) ? preset : undefined).then(() => router.replace("/trips/new/destination"));
  }, [isNew, preset, router]);

  // Review state “advisory”: pick Cartagena (level 3) so the S7 tile shows.
  useEffect(() => {
    if (review === "advisory") wizardService.save({ destinationId: "cartagena" });
  }, [review]);

  // Debounced so the grid doesn't flash a skeleton on every keystroke.
  const [term, setTerm] = useState(q);
  useEffect(() => {
    const t = setTimeout(() => setTerm(q.trim().toLowerCase()), 180);
    return () => clearTimeout(t);
  }, [q]);
  const results = useQuery(`destinations:${term}`, () => catalogService.searchDestinations(term));
  const found = draft.destinationId ? destinationById(draft.destinationId) : undefined;
  const chosen = found ? withAdvisory(found) : undefined;
  const searching = term.length > 0;

  return (
    <WizardFrame
      step={0}
      title="Where to?"
      lead="Pick a city. You'll choose dates and what to do next."
      next={{
        label: "Next: dates",
        disabled: !chosen,
        onClick: () => router.push("/trips/new/dates"),
        hint: chosen ? <>Going to <strong className="font-semibold text-ink">{chosen.city}</strong></> : undefined,
      }}
    >
      <Input
        label="Search destinations"
        hideLabel
        type="search"
        placeholder="City, country or airport code"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        leading={<Search className="size-[18px]" strokeWidth={1.5} />}
        autoComplete="off"
      />

      {chosen && chosen.advisoryLevel >= 2 && (
        <div className="mt-4 rounded-lg border border-line bg-surface p-4 shadow-card" role="status">
          <AdvisoryStamp level={chosen.advisoryLevel} long />
          <p className="mt-3 text-base text-ink-2">The U.S. State Department has an advisory for {chosen.country}.</p>
          <Button variant="ghost" size="sm" className="mt-2 -ml-3" onClick={() => setAdvisory(true)}>
            Read the advisory
          </Button>
        </div>
      )}

      <h3 className="mt-8 mb-3 font-sans text-sm font-semibold tracking-normal text-ink-2" aria-live="polite">
        {searching
          ? results.status === "success"
            ? results.data.length === 0
              ? "No results"
              : `${results.data.length} ${results.data.length === 1 ? "destination" : "destinations"}`
            : "Searching…"
          : "Popular destinations"}
      </h3>

      {results.status === "loading" && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="aspect-[4/5] rounded-md" />)}
        </div>
      )}
      {results.status === "error" && <ErrorState body={results.error} onRetry={results.retry} />}
      {results.status === "success" &&
        (results.data.length === 0 ? (
          <div className="rounded-lg border border-dashed border-line-strong px-5 py-8 text-center">
            <p className="text-base font-medium text-ink">No destinations match “{term}”.</p>
            <p className="mt-1 text-sm text-ink-3">Try a city or country, like Lisbon or Japan.</p>
            <Button variant="secondary" size="sm" className="mt-4" onClick={() => setQ("")}>
              Show popular destinations
            </Button>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {results.data.map((d) => (
              <li key={d.id}>
                <DestinationCard d={d} selected={d.id === draft.destinationId} onSelect={() => set({ destinationId: d.id })} />
              </li>
            ))}
          </ul>
        ))}

      {chosen && <AdvisorySheet destinationId={chosen.id} open={advisory} onClose={() => setAdvisory(false)} />}
    </WizardFrame>
  );
}

function DestinationCard({ d, selected, onSelect }: { d: Destination; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "tile-wash tile-wash-auto group block w-full rounded-md border bg-surface p-1.5 text-left shadow-card transition-[border-color,box-shadow] duration-fast hover:shadow-card-hover",
        selected ? "border-olive-600 ring-[3px] ring-olive-200" : "border-line hover:border-line-strong",
      )}
    >
      <span className="relative block aspect-[4/3] overflow-hidden rounded-sm bg-sunken">
        <Photo src={d.heroPhoto} alt="" fill sizes="(min-width: 640px) 240px, 45vw" className="photo-grade object-cover" />
        {selected && (
          <span className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-olive-600 text-white">
            <Check aria-hidden className="size-4" strokeWidth={2.25} />
          </span>
        )}
      </span>
      <span className="flex items-end justify-between gap-2 px-1.5 pt-2 pb-1">
        <span className="min-w-0">
          <span className="block truncate font-display text-lg leading-tight text-ink">{d.city}</span>
          <span className="block truncate text-sm text-ink-3">{d.country}</span>
        </span>
        <span className="font-mono text-xs text-ink-3">{d.airportCode}</span>
      </span>
    </button>
  );
}
