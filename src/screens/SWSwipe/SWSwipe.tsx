"use client";
// SW · Swipe activities — PROTOTYPE_SPEC §7-D. One card at a time, the next one peeking underneath.
// Drag right = keep, left = skip (→ / ← on the keyboard). (✕ Skip) · (i) details · (♥ Keep, clay) · (↶ Undo).
// [Run itinerary] unlocks at 3 keeps. End of deck: “That's everything for {city}.”
// Gesture rules (gestures skill): 1:1 tracking on a motion value, release finishes with a spring seeded with the
// drag velocity, dismiss on distance OR velocity, fast snap-back, rotation and stamps derived from the same x.
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue, type PanInfo } from "motion/react";
import { Compass, Drama, Flower2, Heart, Info, Landmark, Moon, Mountain, Palette, RotateCcw, ShoppingBag, Undo2, Utensils, Waves, X } from "lucide-react";
import type { Activity, Interest } from "@/lib/types";
import { cn } from "@/lib/cn";
import { formatRange, formatTime, pluralize } from "@/lib/format";
import { interestLabel } from "@/lib/labels";
import { Button } from "@/components/Button";
import { EmptyState, ErrorState, LoadingBlock, Skeleton } from "@/components/Feedback";
import { ConfirmDialog, Sheet } from "@/components/Overlay";
import { Stamp } from "@/components/Stamp";
import { StylizedMap } from "@/components/StylizedMap";
import { InnerHeader } from "@/components/shell/Headers";
import { catalogService } from "@/services/catalog";
import { tripsService, type TripWithDestination } from "@/services/trips";
import { useQuery } from "@/services/useQuery";
import { useReviewState, useRouteId } from "../_shared/hooks";
import { Photo } from "@/components/Photo";

const MIN_KEEPS = 3;
const DISTANCE = 110; // px past which a release decides
const VELOCITY = 400; // px/s: a flick decides even over a short distance…
const FLICK_MIN = 32; // …once the card has actually moved this far (a slightly shaky tap is not a flick)

type Decision = { id: string; keep: boolean };

export function SWSwipe() {
  const id = useRouteId();
  const review = useReviewState();
  const trip = useQuery(`trip:${id}`, () => tripsService.get(id));
  const acts = useQuery(`activities:${trip.status === "success" ? trip.data.destinationId : "waiting"}`, () =>
    trip.status === "success" ? catalogService.activities(trip.data.destinationId) : new Promise<Activity[]>(() => {}),
  );
  const loading = review === "loading" || trip.status === "loading" || acts.status === "loading";
  const error = review === "error" ? "We couldn't load activities. Check your connection and try again." : trip.status === "error" ? trip.error : acts.status === "error" ? acts.error : null;

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-0.75rem)] max-w-xl flex-col lg:min-h-0">
      <InnerHeader title="Tell us what you love" sub={trip.status === "success" ? `${trip.data.destination.city} · ${formatRange(trip.data.startDate, trip.data.endDate)}` : undefined} back={`/trips/${id}`} />
      {loading && !error && <DeckSkeleton />}
      {error && <ErrorState body={error} onRetry={() => (trip.status === "error" ? trip.retry() : acts.status === "error" ? acts.retry() : location.reload())} />}
      {!loading && !error && trip.status === "success" && acts.status === "success" && (
        <Deck key={trip.data.id} trip={trip.data} activities={acts.data} forceEnd={review === "end-of-deck"} />
      )}
    </div>
  );
}

/** Interests first (W4), then the rest, keeping the catalog order inside each group. */
function orderDeck(all: Activity[], interests: string[]) {
  return [...all.filter((a) => interests.includes(a.category)), ...all.filter((a) => !interests.includes(a.category))];
}

function Deck({ trip, activities, forceEnd }: { trip: TripWithDestination; activities: Activity[]; forceEnd: boolean }) {
  const router = useRouter();
  const order = useMemo(() => orderDeck(activities, trip.preferences.interests), [activities, trip.preferences.interests]);
  // Local, so the deck never waits on a revalidation. Choices already made count (and can be undone).
  const [decided, setDecided] = useState<Decision[]>(() =>
    forceEnd
      ? order.map((a, i) => ({ id: a.id, keep: i % 2 === 0 }))
      : order.filter((a) => trip.likedActivityIds.includes(a.id) || trip.skippedActivityIds.includes(a.id)).map((a) => ({ id: a.id, keep: trip.likedActivityIds.includes(a.id) })),
  );
  const [command, setCommand] = useState<{ keep: boolean; n: number } | null>(null);
  const [returning, setReturning] = useState<Decision | null>(null);
  const [info, setInfo] = useState<Activity | null>(null);
  const [announce, setAnnounce] = useState("");
  // Undo walks back what was decided on this visit, newest first. Decisions saved on an earlier visit are shown
  // in the count but are not undone silently (they would change a card that isn't on screen).
  const [history, setHistory] = useState<string[]>([]);
  const busy = useRef(false);
  // Presses never wait on the animation: a press during a fly-out lands that card at once and queues the next.
  const queue = useRef<boolean[]>([]);
  const finishRef = useRef<(() => void) | null>(null);

  const remaining = order.filter((a) => !decided.some((d) => d.id === a.id));
  const top = remaining[0];
  const next = remaining[1];
  const keeps = decided.filter((d) => d.keep).length;
  const total = order.length;

  const commit = useCallback(
    (a: Activity, keep: boolean) => {
      busy.current = false;
      finishRef.current = null;
      setCommand(null);
      setReturning(null);
      setDecided((d) => [...d, { id: a.id, keep }]);
      setHistory((h) => [...h, a.id]);
      setAnnounce(`${keep ? "Kept" : "Skipped"} ${a.title}.`);
      tripsService.swipe(trip.id, a.id, keep).catch(() => {});
    },
    [trip.id],
  );

  const decide = useCallback(
    (keep: boolean) => {
      if (!top) return;
      if (busy.current) {
        queue.current.push(keep);
        finishRef.current?.();
        return;
      }
      busy.current = true;
      setCommand((c) => ({ keep, n: (c?.n ?? 0) + 1 }));
    },
    [top],
  );

  // Next queued press, once the previous card has landed and the new top card is mounted.
  useEffect(() => {
    if (busy.current || queue.current.length === 0) return;
    decide(queue.current.shift()!);
  }, [decided, decide]);

  const undo = () => {
    const lastId = history.at(-1);
    const last = decided.find((d) => d.id === lastId);
    if (!last || busy.current) return;
    queue.current = [];
    setCommand(null);
    setReturning(last);
    setHistory((h) => h.slice(0, -1));
    setDecided((d) => d.filter((x) => x.id !== last.id));
    const a = order.find((x) => x.id === last.id);
    setAnnounce(a ? `Back to ${a.title}.` : "");
    tripsService.undoSwipe(trip.id, last.id).catch(() => {});
  };

  // Start over wipes every choice, so it says so and can be taken back.
  const startOver = () => {
    const before = { decided, history };
    setReturning(null);
    setDecided([]);
    setHistory([]);
    setAnnounce("Starting over.");
    tripsService.resetSwipes(trip.id).catch(() => {});
    toast.success(`Cleared ${pluralize(before.decided.length, "choice", "choices")}.`, {
      action: {
        label: "Undo",
        onClick: () => {
          setDecided(before.decided);
          setHistory(before.history);
          setAnnounce("Choices restored.");
          Promise.all(before.decided.map((d) => tripsService.swipe(trip.id, d.id, d.keep))).catch(() => {});
        },
      },
    });
  };

  const undoRef = useRef(undo);
  useEffect(() => {
    undoRef.current = undo;
  });

  // ← / → anywhere on the page, unless typing or a sheet is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target instanceof Element ? e.target : null;
      if (t?.closest("input, textarea, select, [contenteditable]") || document.querySelector("dialog[open]")) return;
      if (e.key === "z" || e.key === "Backspace") {
        e.preventDefault();
        undoRef.current();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        decide(true);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        decide(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [decide]);

  // A trip that already has days asks first: running again replaces them (same guard as I1's Re-run).
  const [confirmRun, setConfirmRun] = useState(false);
  const go = () => {
    setConfirmRun(false); // this screen can stay mounted behind the next ones: don't come back to an open dialog
    router.push(`/trips/${trip.id}/running`);
  };
  const run = () => (trip.itinerary.length > 0 ? setConfirmRun(true) : go());
  const canRun = keeps >= MIN_KEEPS;
  const position = Math.min(decided.length + 1, total);

  return (
    <>
      {/* Progress “5 / 12” */}
      <div className="mb-4 flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-label="Activities reviewed" aria-valuemin={0} aria-valuemax={total} aria-valuenow={decided.length}>
          <div className="h-full origin-left rounded-full bg-olive-600 transition-[scale] duration-base ease-soft" style={{ scale: `${total ? decided.length / total : 0} 1` }} />
        </div>
        <span className="text-sm text-ink-2 tabular">
          {top ? position : total} / {total}
        </span>
      </div>
      <p className="sr-only" aria-live="polite">{announce}</p>

      {top ? (
        <>
          <div className="relative mx-auto aspect-[3/4] max-h-[54dvh] w-full max-w-sm lg:max-h-[520px]">
            <Stack
              key={top.id + (returning?.id === top.id ? ":back" : "")}
              top={top}
              next={next}
              command={command}
              enterFrom={returning?.id === top.id ? (returning.keep ? "right" : "left") : null}
              onDecided={commit}
              finishRef={finishRef}
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-4" role="group" aria-label="Decide">
            <RoundButton label="Undo last" size="sm" onClick={undo} disabled={history.length === 0}>
              <Undo2 className="size-5" strokeWidth={1.75} />
            </RoundButton>
            <RoundButton label={`Skip ${top.title}`} size="lg" onClick={() => decide(false)}>
              <X className="size-7" strokeWidth={1.75} />
            </RoundButton>
            <RoundButton label={`Keep ${top.title}`} size="lg" tone="clay" onClick={() => decide(true)}>
              <Heart className="size-7 fill-current" strokeWidth={1.5} />
            </RoundButton>
            <RoundButton label={`Details for ${top.title}`} size="sm" onClick={() => setInfo(top)}>
              <Info className="size-5" strokeWidth={1.75} />
            </RoundButton>
          </div>
          <p className="mt-3 hidden text-center text-sm text-ink-3 lg:block">
            Drag the card, or press <kbd className="rounded-sm border border-line px-1.5 font-mono text-xs">←</kbd> to skip,{" "}
            <kbd className="rounded-sm border border-line px-1.5 font-mono text-xs">→</kbd> to keep and{" "}
            <kbd className="rounded-sm border border-line px-1.5 font-mono text-xs">Z</kbd> to undo.
          </p>
        </>
      ) : (
        <EmptyState
          title={`That's everything for ${trip.destination.city}.`}
          body={canRun ? `You kept ${pluralize(keeps, "activity", "activities")}. Let's organize them by day.` : `You kept ${keeps}. Keep at least ${MIN_KEEPS} to build an itinerary.`}
          illustration="route"
          className="my-auto"
          action={
            <div className="flex flex-col items-center gap-2">
              {canRun && <Button onClick={run}>Run itinerary</Button>}
              {history.length > 0 && (
                <Button variant="ghost" icon={<Undo2 aria-hidden className="size-[18px]" strokeWidth={1.5} />} onClick={undo}>
                  Undo last
                </Button>
              )}
              <Button variant={canRun ? "ghost" : "primary"} icon={<RotateCcw aria-hidden className="size-[18px]" strokeWidth={1.5} />} onClick={startOver}>
                Start over
              </Button>
            </div>
          }
        />
      )}

      {top && (
        <div className="sticky bottom-0 z-sticky -mx-4 mt-auto border-t border-line bg-paper/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm lg:static lg:mx-0 lg:mt-8 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
          <Button block onClick={run} disabled={!canRun} className="lg:mx-auto lg:w-auto lg:min-w-64">
            {canRun ? `Run itinerary · ${keeps} kept` : `Keep at least ${MIN_KEEPS} to run`}
          </Button>
        </div>
      )}

      <ActivitySheet activity={info} onClose={() => setInfo(null)} />
      <ConfirmDialog
        open={confirmRun}
        onClose={() => setConfirmRun(false)}
        onConfirm={go}
        title="Replace your itinerary?"
        body="We'll organize your kept activities into new days. Changes you made to days and times will be replaced."
        confirmLabel="Replace itinerary"
      />
    </>
  );
}

function RoundButton({ label, size, tone, children, ...rest }: { label: string; size: "sm" | "lg"; tone?: "clay" } & Omit<ComponentProps<"button">, "aria-label">) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border transition-[scale,background-color,border-color] duration-fast ease-soft active:scale-[.98] disabled:opacity-40",
        size === "lg" ? "size-16" : "size-12",
        tone === "clay" ? "border-clay bg-clay text-white hover:bg-clay/90" : "border-line-strong bg-surface text-ink-2 hover:border-ink-3 hover:text-ink",
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** The top card plus the one peeking underneath; keyed by the top card so each gets a fresh x. */
function Stack({
  top,
  next,
  command,
  enterFrom,
  onDecided,
  finishRef,
}: {
  top: Activity;
  next?: Activity;
  command: { keep: boolean; n: number } | null;
  enterFrom: "left" | "right" | null;
  onDecided: (a: Activity, keep: boolean) => void;
  finishRef: { current: (() => void) | null };
}) {
  const reduce = useReducedMotion();
  // A full viewport width (plus room for the 8° tilt) always clears the screen, wherever the card sits.
  const offscreen = typeof window === "undefined" ? 1200 : window.innerWidth + 80;
  const x = useMotionValue(enterFrom === "right" ? offscreen : enterFrom === "left" ? -offscreen : 0);
  const opacity = useMotionValue(1);
  const gone = useRef(false);
  // The next card rises as the top one leaves (linked to the same x, so it follows reversals too).
  const nextScale = useTransform(x, [-220, 0, 220], [1, 0.95, 1]);
  const nextY = useTransform(x, [-220, 0, 220], [0, 12, 0]);

  useEffect(() => {
    if (enterFrom) animate(x, 0, reduce ? { duration: 0 } : { type: "spring", duration: 0.45, bounce: 0 });
  }, [enterFrom, reduce, x]);

  const fling = useCallback(
    (keep: boolean, velocity = 0) => {
      if (gone.current) return;
      gone.current = true;
      let landed = false;
      const done = () => {
        if (landed) return;
        landed = true;
        onDecided(top, keep);
      };
      const controls = reduce
        ? animate(opacity, 0, { duration: 0.15, ease: "easeOut" })
        : animate(x, (keep ? 1 : -1) * offscreen, {
            type: "spring",
            stiffness: 320,
            damping: 36,
            velocity: velocity || (keep ? 900 : -900),
            restDelta: 40,
            restSpeed: 400,
          });
      // Another press mid-flight lands this card now instead of waiting for the spring.
      finishRef.current = () => {
        controls.stop();
        done();
      };
      controls.then(done);
    },
    [finishRef, offscreen, onDecided, opacity, reduce, top, x],
  );

  // Buttons and arrow keys fly the card out the same way a drag does.
  useEffect(() => {
    if (command) fling(command.keep);
  }, [command, fling]);

  const onDragEnd = (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    const { offset, velocity } = info;
    if (offset.x > DISTANCE || (velocity.x > VELOCITY && offset.x > FLICK_MIN)) fling(true, velocity.x);
    else if (offset.x < -DISTANCE || (velocity.x < -VELOCITY && offset.x < -FLICK_MIN)) fling(false, velocity.x);
    else animate(x, 0, reduce ? { duration: 0 } : { type: "spring", duration: 0.35, bounce: 0, velocity: velocity.x });
  };

  return (
    <>
      {next && (
        <motion.div aria-hidden className="absolute inset-0" style={{ scale: nextScale, y: nextY }}>
          <Card a={next} />
        </motion.div>
      )}
      <SwipeLayer x={x} opacity={opacity} onDragEnd={onDragEnd}>
        <Card a={top} x={x} priority />
      </SwipeLayer>
    </>
  );
}

function SwipeLayer({ x, opacity, onDragEnd, children }: { x: MotionValue<number>; opacity: MotionValue<number>; onDragEnd: (e: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => void; children: ReactNode }) {
  const rotate = useTransform(x, [-240, 0, 240], [-8, 0, 8]);
  return (
    <motion.div
      className="absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing"
      style={{ x, rotate, opacity }}
      drag="x"
      dragMomentum={false}
      dragSnapToOrigin={false}
      onDragEnd={onDragEnd}
    >
      {children}
    </motion.div>
  );
}

const duration = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ""}` : `${min} min`);

const INTEREST_ICON: Record<Interest, typeof Heart> = {
  food: Utensils,
  culture: Drama,
  nature: Mountain,
  nightlife: Moon,
  wellness: Flower2,
  adventure: Compass,
  shopping: ShoppingBag,
  history: Landmark,
  art: Palette,
  beaches: Waves,
};

function Card({ a, x, priority }: { a: Activity; x?: MotionValue<number>; priority?: boolean }) {
  const Icon = INTEREST_ICON[a.category];
  return (
    <article data-no-reveal className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface p-1.5 shadow-lift">
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-md bg-sunken">
        {a.photo ? (
          <Photo src={a.photo} alt={a.photoAlt ?? ""} fill loading={priority ? "eager" : undefined} fetchPriority={priority ? "high" : undefined} draggable={false} sizes="(min-width: 640px) 384px, 90vw" className="photo-grade pointer-events-none object-cover" />
        ) : (
          // No photo of this activity yet: a postcard mat with its category, never a photo of somewhere else.
          <div className="flex h-full flex-col items-center justify-center gap-3 bg-sand text-olive-800">
            <Icon aria-hidden className="size-16" strokeWidth={1.1} />
            <span className="stamp border-olive-800/40 text-olive-800">Photo coming soon</span>
          </div>
        )}
        {x && <DecisionStamps x={x} />}
      </div>
      <div className="px-3 pt-3 pb-2.5">
        <h2 className="text-2xl leading-tight text-balance">{a.title}</h2>
        <p className="mt-0.5 text-sm text-ink-3">{a.area}</p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <Stamp tone="sand">{interestLabel(a.category)}</Stamp>
          <Stamp tone="ink">{duration(a.durationMin)}</Stamp>
          {a.priceHint && <Stamp tone="ink">{a.priceHint}</Stamp>}
        </div>
      </div>
    </article>
  );
}

/** “KEEP” / “SKIP” fade in with the drag, from the same x (one source of truth). */
function DecisionStamps({ x }: { x: MotionValue<number> }) {
  const keep = useTransform(x, [16, 110], [0, 1]);
  const skip = useTransform(x, [-110, -16], [1, 0]);
  return (
    <>
      <motion.span aria-hidden style={{ opacity: keep }} className="stamp absolute top-4 left-4 h-9 rotate-[-8deg] border-2 border-olive-600 bg-surface/90 px-3 text-sm text-olive-700">
        Keep
      </motion.span>
      <motion.span aria-hidden style={{ opacity: skip }} className="stamp absolute top-4 right-4 h-9 rotate-[8deg] border-2 border-ink bg-surface/90 px-3 text-sm text-ink">
        Skip
      </motion.span>
    </>
  );
}

/** (i) Details: blurb, hours, area and a mini map. */
export function ActivitySheet({ activity, onClose }: { activity: Activity | null; onClose: () => void }) {
  return (
    <Sheet open={!!activity} onClose={onClose} title={activity?.title ?? ""} description={activity ? `${activity.area} · ${interestLabel(activity.category)}` : undefined}>
      {activity && (
        <div className="space-y-4">
          <p className="max-w-[60ch] text-base text-ink-2">{activity.blurb}</p>
          <dl className="grid grid-cols-3 gap-2 text-sm">
            <div className="rounded-md bg-sunken px-3 py-2.5">
              <dt className="text-ink-3">Hours</dt>
              <dd className="mt-0.5 text-ink tabular">{activity.opens && activity.closes ? `${formatTime(activity.opens)}–${formatTime(activity.closes)}` : "All day"}</dd>
            </div>
            <div className="rounded-md bg-sunken px-3 py-2.5">
              <dt className="text-ink-3">Takes</dt>
              <dd className="mt-0.5 text-ink tabular">{duration(activity.durationMin)}</dd>
            </div>
            <div className="rounded-md bg-sunken px-3 py-2.5">
              <dt className="text-ink-3">Price</dt>
              <dd className="mt-0.5 text-ink">{activity.priceHint ?? "Free"}</dd>
            </div>
          </dl>
          <StylizedMap pins={[{ x: activity.coords[0], y: activity.coords[1], label: "•" }]} route={false} label={`Map: ${activity.title} in ${activity.area}`} />
        </div>
      )}
    </Sheet>
  );
}

function DeckSkeleton() {
  return (
    <LoadingBlock label="Loading activities">
      <Skeleton className="mb-4 h-1.5 w-full rounded-full" />
      <Skeleton className="mx-auto aspect-[3/4] max-h-[54dvh] w-full max-w-sm rounded-xl" />
      <div className="mt-5 flex justify-center gap-4">
        <Skeleton className="size-12 rounded-full" />
        <Skeleton className="size-16 rounded-full" />
        <Skeleton className="size-16 rounded-full" />
        <Skeleton className="size-12 rounded-full" />
      </div>
    </LoadingBlock>
  );
}
