"use client";
// G1 · Running — PROTOTYPE_SPEC §7-D. 2–3 s: the dashed route draws between the kept activities' pins on the
// stylized map while the copy cycles. Success → I1. Forced failure (S9): “We couldn't build your itinerary.”
// [Try again] · (Edit choices). A run that takes longer than TIMEOUT_MS counts as failed: never an endless wait.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Button, ButtonLink } from "@/components/Button";
import { ErrorState } from "@/components/Feedback";
import { StylizedMap, type MapPin } from "@/components/StylizedMap";
import { InnerHeader } from "@/components/shell/Headers";
import { catalogService } from "@/services/catalog";
import { tripsService } from "@/services/trips";
import { useQuery } from "@/services/useQuery";
import { useReviewState, useRouteId } from "../_shared/hooks";

const COPY = ["Grouping by neighborhood…", "Checking opening hours…", "Balancing your days…"];
/** The run itself takes about 2.6 s. */
const TIMEOUT_MS = 12_000;
// Shown while the trip loads, so the map never sits empty.
const PLACEHOLDER: MapPin[] = [
  { x: 0.12, y: 0.3 },
  { x: 0.34, y: 0.62 },
  { x: 0.55, y: 0.28 },
  { x: 0.78, y: 0.55 },
  { x: 0.9, y: 0.2 },
];

export function G1Running() {
  const id = useRouteId();
  const router = useRouter();
  const review = useReviewState();
  const reduce = useReducedMotion();
  const trip = useQuery(`trip:${id}`, () => tripsService.get(id));
  const acts = useQuery(`activities:${trip.status === "success" ? trip.data.destinationId : "waiting"}`, () =>
    trip.status === "success" ? catalogService.activities(trip.data.destinationId) : new Promise<never>(() => {}),
  );
  const [phase, setPhase] = useState<"running" | "failed">(review === "error" ? "failed" : "running");
  const [line, setLine] = useState(0);
  const [attempt, setAttempt] = useState(0);

  // One run per visit and per “Try again”. Next keeps this screen mounted after leaving it (effects stop and
  // start again on return), so “already started” can't be remembered in a ref: the second run would never begin.
  // The run waits a tick so StrictMode's double mount doesn't start two. Review states never run it.
  useEffect(() => {
    if (review) return;
    let live = true;
    const settle = (done: () => void) => {
      if (!live) return;
      live = false;
      clearTimeout(timeout);
      done();
    };
    const start = setTimeout(() => {
      tripsService.runItinerary(id).then(
        () => settle(() => router.replace(`/trips/${id}/itinerary`)),
        () => settle(() => setPhase("failed")),
      );
    }, 0);
    const timeout = setTimeout(() => settle(() => setPhase("failed")), TIMEOUT_MS);
    return () => {
      live = false;
      clearTimeout(start);
      clearTimeout(timeout);
      // The next visit starts clean, not on this one's error.
      setPhase("running");
      setLine(0);
    };
  }, [id, router, review, attempt]);

  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => setLine((l) => (l + 1) % COPY.length), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const liked = trip.status === "success" && acts.status === "success" ? acts.data.filter((a) => trip.data.likedActivityIds.includes(a.id)) : [];
  // West to east, so the drawn route reads as one journey rather than a zigzag.
  const pins: MapPin[] = liked.length ? [...liked].sort((a, b) => a.coords[0] - b.coords[0]).map((a) => ({ x: a.coords[0], y: a.coords[1] })) : PLACEHOLDER;
  const city = trip.status === "success" ? trip.data.destination.city : "your city";

  return (
    <div className="mx-auto max-w-xl">
      <InnerHeader title="Building your itinerary" back={`/trips/${id}/swipe`} />
      {phase === "failed" ? (
        <ErrorState
          title="We couldn't build your itinerary."
          body="Your choices are saved. Try again, or change what you kept."
          onRetry={() => {
            setPhase("running");
            setAttempt((n) => n + 1);
          }}
          secondary={<ButtonLink href={`/trips/${id}/swipe`} variant="ghost">Edit choices</ButtonLink>}
        />
      ) : (
        <div className="pt-4 lg:pt-8" role="status" aria-live="polite">
          <StylizedMap key={pins.length} pins={pins} draw label={`Map of ${city} with the places you kept`} />
          <div className="mt-6 h-8 overflow-hidden text-center">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={line}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0, transition: { duration: 0.15 } } : { opacity: 0, y: -8, transition: { duration: 0.15, ease: [0.23, 1, 0.32, 1] } }}
                transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                className="text-lg text-ink"
              >
                {COPY[line]}
              </motion.p>
            </AnimatePresence>
          </div>
          <p className="mt-1 text-center text-sm text-ink-3">
            {liked.length ? `${liked.length} places in ${city}` : "Organizing your days"}
          </p>
          {review === "loading" && (
            <div className="mt-6 text-center">
              <Button variant="ghost" size="sm" onClick={() => router.push(`/trips/${id}/itinerary`)}>Skip preview</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
