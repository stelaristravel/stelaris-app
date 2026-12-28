"use client";
// Mini rating when an activity ends (Home › Today, Timeline, item sheet): five stars, an optional comment and an
// X to leave without rating. The answer is saved with the trip; closing it means it isn't asked again.
import { useId, useState, type KeyboardEvent } from "react";
import { Star, X } from "lucide-react";
import { toast } from "sonner";
import type { ItineraryItem } from "@/lib/types";
import { cn } from "@/lib/cn";
import { feedbackKey } from "@/lib/feedback";
import { Button, IconButton } from "@/components/Button";
import { Textarea } from "@/components/Field";
import { tripsService, type TripWithDestination } from "@/services/trips";
import { useAction } from "@/services/useQuery";

const STARS = [1, 2, 3, 4, 5];
const MEANING = ["", "Not at all", "Not really", "Maybe", "Yes", "Absolutely"];

export function RateActivity({ trip, item, inSheet, className }: { trip: TripWithDestination; item: ItineraryItem; inSheet?: boolean; className?: string }) {
  const id = useId();
  const key = feedbackKey(item);
  const saved = trip.feedback?.[key];
  const [editing, setEditing] = useState(false);
  const [stars, setStars] = useState(saved?.stars ?? 0);
  const [comment, setComment] = useState(saved?.comment ?? "");
  const rate = useAction(tripsService.rate);

  const submit = async () => {
    if (!stars) return;
    if (await rate.run(trip.id, key, { stars, comment: comment.trim() || undefined })) {
      setEditing(false);
      toast.success("Thanks. Your rating is saved.");
    }
  };
  const close = () => {
    if (editing) return setEditing(false);
    tripsService.rate(trip.id, key, {}).catch(() => {});
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = Math.min(5, Math.max(1, stars + step));
    setStars(next);
    document.getElementById(`${id}-${next}`)?.focus();
  };

  if (inSheet && saved?.stars && !editing)
    return (
      <div className={cn("flex items-center justify-between gap-3 rounded-md bg-sunken px-4 py-2", className)}>
        <p className="text-sm text-ink-2">
          You rated it <span className="font-semibold text-ink tabular">{saved.stars} of 5</span>
        </p>
        <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>Change</Button>
      </div>
    );

  return (
    <section aria-labelledby={`${id}-q`} className={cn("rounded-md border border-line p-4", !inSheet && "swap-in bg-surface", className)}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          {!inSheet && <p className="text-sm text-ink-2">{item.title}</p>}
          <h3 id={`${id}-q`} className="font-sans text-base font-semibold tracking-normal text-ink">Would you recommend this activity?</h3>
        </div>
        {(!inSheet || editing) && (
          <IconButton label="Close without rating" onClick={close} className="-mt-2 -mr-2">
            <X className="size-5" strokeWidth={1.5} />
          </IconButton>
        )}
      </div>

      <div className="mt-1 flex flex-wrap items-center gap-x-3">
        <div role="radiogroup" aria-labelledby={`${id}-q`} onKeyDown={onKeyDown} className="-ml-2 flex">
          {STARS.map((n) => (
            <button
              key={n}
              id={`${id}-${n}`}
              type="button"
              role="radio"
              aria-checked={stars === n}
              aria-label={`${n} of 5, ${MEANING[n].toLowerCase()}`}
              tabIndex={stars === n || (!stars && n === 1) ? 0 : -1}
              onClick={() => setStars(n)}
              className="flex size-11 items-center justify-center rounded-full text-olive-600 transition-[scale] duration-fast ease-soft active:scale-[.94]"
            >
              <Star aria-hidden className={cn("size-7", n <= stars ? "fill-current" : "text-line-strong")} strokeWidth={1.5} />
            </button>
          ))}
        </div>
        {stars > 0 && <span className="text-sm text-ink-2" aria-hidden>{MEANING[stars]}</span>}
      </div>
      <p className="mt-1 text-sm text-ink-3">Your answer helps us improve future recommendations.</p>

      {stars > 0 && (
        <div className="swap-in mt-3">
          <Textarea label="Comments" optional rows={2} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What should other travelers know?" />
          {rate.error && <p role="alert" className="mt-2 text-sm text-danger">{rate.error}</p>}
          <Button size="sm" className="mt-3" onClick={submit} loading={rate.pending}>Send rating</Button>
        </div>
      )}
    </section>
  );
}
