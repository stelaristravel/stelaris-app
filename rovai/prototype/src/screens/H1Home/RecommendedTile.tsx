"use client";
// H1 · Recommended (user request, Dec 14 2026). A manual slider of destinations: the arrows (or ← →) move it a
// card at a time, and the cards always fit the tile exactly, so none hangs off the edge. Each card can be
// liked or skipped like the swipe deck: drag right to like, left to skip, or use the ♥ / ✕ buttons.
// Likes and skips are saved on the traveler (users.rateDestination) and shape the order next time: skipped
// places leave, liked ones lead, and places near what they liked come next. In-session the order holds still,
// so nothing jumps under the pointer; a skip can be undone from the toast.
import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform, type PanInfo } from "motion/react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Heart, X } from "lucide-react";
import type { Destination, DestinationTaste } from "@/lib/types";
import { cn } from "@/lib/cn";
import { BentoTile, TileHeader } from "@/components/Layout";
import { IconButton } from "@/components/Button";
import { ErrorState, Skeleton } from "@/components/Feedback";
import { Photo } from "@/components/Photo";
import { catalogService } from "@/services/catalog";
import { usersService } from "@/services/users";
import { useCurrentUser } from "@/services/session";
import { useQuery } from "@/services/useQuery";

type Verdict = "like" | "skip" | null;
const GAP = 12; // gap-3
const DISTANCE = 90; // px of drag that decides
const VELOCITY = 500; // or a quick flick
const FLICK_MIN = 24;

/** Liked first, then the closest to anything liked, then the catalog's order. */
function rank(dests: Destination[], taste: DestinationTaste | undefined): string[] {
  const liked = dests.filter((d) => taste?.liked.includes(d.id));
  const near = (d: Destination) =>
    liked.length ? Math.min(...liked.map((l) => Math.hypot(l.coords[0] - d.coords[0], l.coords[1] - d.coords[1]))) : 0;
  return dests
    .map((d, i) => ({ id: d.id, i, liked: taste?.liked.includes(d.id) ? 0 : 1, near: near(d) }))
    .sort((a, b) => a.liked - b.liked || a.near - b.near || a.i - b.i)
    .map((x) => x.id);
}

export function RecommendedTile({ exclude, wide }: { exclude: string[]; wide?: boolean }) {
  const dests = useQuery("destinations", catalogService.destinations);
  const me = useCurrentUser();
  const savedTaste = me.status === "success" && me.data ? me.data.taste : undefined;
  const [local, setLocal] = useState<Record<string, Verdict>>({});
  const [announce, setAnnounce] = useState("");

  // The order is fixed once, from what was saved before this visit.
  const [order, setOrder] = useState<string[] | null>(null);
  if (order === null && dests.status === "success" && me.status !== "loading") {
    setOrder(rank(dests.data, savedTaste));
  }

  const verdictOf = (id: string): Verdict =>
    id in local ? local[id] : savedTaste?.liked.includes(id) ? "like" : savedTaste?.skipped.includes(id) ? "skip" : null;
  const byId = useMemo(() => new Map(dests.status === "success" ? dests.data.map((d) => [d.id, d]) : []), [dests]);
  // Trips load on their own schedule: places already in a trip are filtered at display time, not frozen in.
  const visible = (order ?? []).filter((id) => !exclude.includes(id) && verdictOf(id) !== "skip" && byId.has(id)).map((id) => byId.get(id)!);
  const skippedCount = (order ?? []).filter((id) => !exclude.includes(id) && verdictOf(id) === "skip").length;

  const rate = (d: Destination, verdict: Verdict) => {
    setLocal((m) => ({ ...m, [d.id]: verdict }));
    void usersService.rateDestination(d.id, verdict);
    if (verdict === "skip") {
      setAnnounce(`Skipped ${d.city}.`);
      toast(`Skipped ${d.city}. We'll show you fewer places like it.`, {
        action: { label: "Undo", onClick: () => rate(d, null) },
      });
    } else if (verdict === "like") {
      setAnnounce(`Liked ${d.city}. We'll recommend more places like it.`);
    } else {
      setAnnounce(`${d.city} is back in your recommendations.`);
    }
  };

  const bringBack = () => {
    for (const id of order ?? []) {
      const d = byId.get(id);
      if (d && verdictOf(id) === "skip") {
        setLocal((m) => ({ ...m, [id]: null }));
        void usersService.rateDestination(id, null);
      }
    }
    setAnnounce("Skipped places are back.");
  };

  return (
    <BentoTile className={wide ? "col-span-4 min-w-0 lg:col-span-12" : "col-span-4 min-w-0 lg:col-span-7"}>
      {dests.status === "loading" || order === null ? (
        <>
          <TileHeader title="Recommended" />
          {dests.status === "error" ? (
            <ErrorState body={dests.error} onRetry={dests.retry} className="py-2" />
          ) : (
            <div className={cn("grid gap-3", wide ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" : "grid-cols-2 sm:grid-cols-3")}>
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className={cn("aspect-[4/5]", i === 2 && "hidden sm:block", i === 3 && (wide ? "hidden lg:block" : "hidden"))} />
              ))}
            </div>
          )}
        </>
      ) : (
        <Slider
          items={visible}
          wide={wide}
          verdictOf={verdictOf}
          onRate={rate}
          skippedCount={skippedCount}
          onBringBack={bringBack}
        />
      )}
      <p className="sr-only" aria-live="polite">{announce}</p>
    </BentoTile>
  );
}

function Slider({
  items,
  wide,
  verdictOf,
  onRate,
  skippedCount,
  onBringBack,
}: {
  items: Destination[];
  wide?: boolean;
  verdictOf: (id: string) => Verdict;
  onRate: (d: Destination, v: Verdict) => void;
  skippedCount: number;
  onBringBack: () => void;
}) {
  const reduce = useReducedMotion();
  const viewportRef = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState({ step: 0, perView: 1 });
  const [index, setIndex] = useState(0);

  // Measure one card + gap, and how many fit: the cards are sized in CSS to fill the row exactly.
  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => {
      const card = el.querySelector<HTMLElement>("[data-rec-card]");
      if (!card) return;
      const step = card.offsetWidth + GAP;
      const perView = Math.max(1, Math.round((el.clientWidth + GAP) / step));
      setMetrics((m) => (m.step === step && m.perView === perView ? m : { step, perView }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [items.length]);

  const maxIndex = Math.max(0, items.length - metrics.perView);
  const at = Math.min(index, maxIndex); // a skip near the end pulls the row back so it stays full
  const go = (to: number) => setIndex(Math.max(0, Math.min(maxIndex, to)));

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(at + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(at - 1);
    }
  };

  const first = items.length ? at + 1 : 0;
  const last = Math.min(items.length, at + metrics.perView);

  return (
    <>
      <TileHeader
        title="Recommended"
        action={
          <div className="flex items-center gap-1">
            <Link href="/trips/new/destination?new=1" className="hit-44 mr-2 rounded-sm text-sm font-semibold text-olive-600 hover:underline">
              See all
            </Link>
            <IconButton label="Previous destinations" tone="surface" className="size-9! lg:size-9!" disabled={at === 0} onClick={() => go(at - 1)} aria-controls="rec-track">
              <ChevronLeft className="size-[18px]" strokeWidth={1.75} />
            </IconButton>
            <IconButton label="Next destinations" tone="surface" className="size-9! lg:size-9!" disabled={at >= maxIndex} onClick={() => go(at + 1)} aria-controls="rec-track">
              <ChevronRight className="size-[18px]" strokeWidth={1.75} />
            </IconButton>
          </div>
        }
      />

      {items.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-md bg-sunken p-4">
          <p className="text-base text-ink-2">You&rsquo;ve gone through all of them. We&rsquo;ll find new places that fit what you liked.</p>
          {skippedCount > 0 && (
            <button type="button" onClick={onBringBack} className="hit-44 rounded-sm text-sm font-semibold text-olive-600 hover:underline">
              Show skipped places again
            </button>
          )}
        </div>
      ) : (
        <>
          {/* The viewport clips the row inside the tile's padding; the small inset keeps shadows and the hover lift visible. */}
          <div
            ref={viewportRef}
            role="region"
            aria-roledescription="carousel"
            aria-label="Recommended destinations"
            tabIndex={0}
            onKeyDown={onKeyDown}
            className="-mx-2 -my-3 overflow-hidden rounded-md px-2 py-3 outline-offset-2"
          >
            <motion.ul
              id="rec-track"
              className={cn("flex gap-3 [--per:2] sm:[--per:3]", wide && "lg:[--per:4]")}
              animate={{ x: -at * metrics.step }}
              transition={reduce ? { duration: 0 } : { type: "spring", duration: 0.5, bounce: 0 }}
            >
              <AnimatePresence initial={false} mode="popLayout">
                {items.map((d, i) => (
                  <RecCard
                    key={d.id}
                    d={d}
                    verdict={verdictOf(d.id)}
                    onRate={(v) => onRate(d, v)}
                    hidden={i < at || i >= at + metrics.perView}
                    reduce={!!reduce}
                  />
                ))}
              </AnimatePresence>
            </motion.ul>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-xs text-ink-3">Drag right to like, left to skip. It shapes what we recommend.</p>
            <p className="shrink-0 font-mono text-xs text-ink-3 tabular" aria-live="polite">
              {first === last ? first : `${first}–${last}`} of {items.length}
            </p>
          </div>
        </>
      )}
    </>
  );
}

function RecCard({ d, verdict, onRate, hidden, reduce }: { d: Destination; verdict: Verdict; onRate: (v: Verdict) => void; hidden: boolean; reduce: boolean }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-180, 0, 180], [-5, 0, 5]);
  const likeO = useTransform(x, [16, DISTANCE], [0, 1]);
  const skipO = useTransform(x, [-DISTANCE, -16], [1, 0]);
  const dragged = useRef(false);
  const liked = verdict === "like";

  const skip = (velocity = -900) => {
    if (reduce) return onRate("skip");
    void animate(x, -260, { type: "spring", duration: 0.32, bounce: 0, velocity }).then(() => onRate("skip"));
  };
  const back = (velocity = 0) => animate(x, 0, reduce ? { duration: 0 } : { type: "spring", duration: 0.35, bounce: 0, velocity });

  const onDragEnd = (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    const { offset, velocity } = info;
    if (offset.x > DISTANCE || (velocity.x > VELOCITY && offset.x > FLICK_MIN)) {
      if (!liked) onRate("like");
      back(velocity.x);
    } else if (offset.x < -DISTANCE || (velocity.x < -VELOCITY && offset.x < -FLICK_MIN)) {
      skip(velocity.x);
    } else back(velocity.x);
    // The click that ends a drag must not open the card.
    window.setTimeout(() => (dragged.current = false), 0);
  };

  return (
    <motion.li
      layout={!reduce}
      data-rec-card
      aria-hidden={hidden || undefined}
      inert={hidden || undefined}
      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94, transition: { duration: 0.2 } }}
      transition={{ type: "spring", duration: 0.45, bounce: 0 }}
      className="w-[calc((100%-(var(--per)-1)*0.75rem)/var(--per))] shrink-0"
    >
      <motion.div
        drag="x"
        dragMomentum={false}
        onDragStart={() => (dragged.current = true)}
        onDragEnd={onDragEnd}
        style={{ x, rotate }}
        className="relative cursor-grab touch-pan-y active:cursor-grabbing"
      >
        {/* The card is a stretched link (its ::after covers the card), so the ♥ / ✕ buttons can sit on the
            photo without nesting controls inside a link. */}
        <div className="tile-wash tile-wash-auto lift relative rounded-md border border-line bg-surface p-1.5 shadow-card active:scale-[.98]">
          <span className="relative block aspect-[4/5] overflow-hidden rounded-sm bg-sunken">
            <Photo src={d.heroPhoto} alt={d.heroAlt} fill draggable={false} sizes="(min-width: 1024px) 200px, 45vw" className="photo-grade pointer-events-none object-cover" />
            {/* Like / Skip fade in with the drag, from the same x. */}
            <motion.span aria-hidden style={{ opacity: likeO }} className="stamp absolute top-3 left-3 h-8 rotate-[-8deg] border-2 border-olive-600 bg-surface/90 px-2.5 text-xs text-olive-700">
              Like
            </motion.span>
            <motion.span aria-hidden style={{ opacity: skipO }} className="stamp absolute top-3 right-3 h-8 rotate-[8deg] border-2 border-ink bg-surface/90 px-2.5 text-xs text-ink">
              Skip
            </motion.span>
            <span className="absolute right-2 bottom-2 z-10 flex items-center gap-1.5">
              <button
                type="button"
                aria-label={`Skip ${d.city}`}
                title="Skip"
                onClick={() => skip()}
                className="hit-44 inline-flex size-9 items-center justify-center rounded-full bg-surface/90 text-ink-2 shadow-button-quiet backdrop-blur-sm transition-[scale,color] duration-fast ease-soft hover:text-ink active:scale-[.94]"
              >
                <X className="size-4" strokeWidth={2} />
              </button>
              <button
                type="button"
                aria-label={liked ? `Liked ${d.city}. Select to undo` : `Like ${d.city}`}
                aria-pressed={liked}
                title={liked ? "Liked" : "Like"}
                onClick={() => onRate(liked ? null : "like")}
                className={cn(
                  "hit-44 inline-flex size-9 items-center justify-center rounded-full shadow-button-quiet backdrop-blur-sm transition-[scale,background-color,color] duration-fast ease-soft active:scale-[.94]",
                  liked ? "bg-olive-600 text-white" : "bg-surface/90 text-olive-600 hover:text-olive-700",
                )}
              >
                <Heart key={liked ? "on" : "off"} className={cn("size-4", liked && "stamp-in fill-current")} strokeWidth={2} />
              </button>
            </span>
          </span>
          <span className="block px-1.5 pt-2 pb-1">
            <Link
              href={`/trips/new/destination?new=1&d=${d.id}`}
              draggable={false}
              onClick={(e) => {
                if (dragged.current) e.preventDefault();
              }}
              className="block truncate font-display text-lg leading-tight outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-olive-500"
            >
              {d.city}
            </Link>
            <span className="block truncate text-xs text-ink-3">{d.country}</span>
          </span>
        </div>
      </motion.div>
    </motion.li>
  );
}
