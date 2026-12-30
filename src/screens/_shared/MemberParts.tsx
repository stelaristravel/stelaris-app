"use client";
// Member & Premium pieces (PROTOTYPE_SPEC §7-G, member views of §7-E): the status timeline (M1 + trip hub Status tab),
// the advisor card, proposal option cards with Approve / Request changes, and the required-note sheet.
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BedDouble, Bike, CalendarX2, CarFront, Check, ExternalLink, MessageSquareText, Plane, TriangleAlert, Undo2, Users } from "lucide-react";
import type { Option, OptionKind, Trip, TripStatus } from "@/lib/types";
import { cn } from "@/lib/cn";
import { formatDate, formatPrice, formatRelative } from "@/lib/format";
import { Avatar } from "@/components/Brand";
import { Button } from "@/components/Button";
import { Textarea } from "@/components/Field";
import { Sheet } from "@/components/Overlay";
import { Stamp } from "@/components/Stamp";
import { hotelPageOf } from "@/mocks/options";
import { ADVISOR } from "@/mocks/people";
import { coverage, memberService } from "@/services/member";
import { travelersLabel } from "@/lib/labels";
import { MEMBER_STEPS } from "@/services/trips";
import { useAction } from "@/services/useQuery";
import { useBranded } from "@/store/brand";
import { Photo } from "@/components/Photo";

// ---- Status timeline (M1) ----

/** “Changes requested” is a detour: shown only when it happened or is happening (brief). */
export function memberSteps(trip: Pick<Trip, "status" | "statusHistory">) {
  const happened = new Set(trip.statusHistory.map((h) => h.status));
  return MEMBER_STEPS.filter((s) => s.status !== "changes_requested" || happened.has("changes_requested") || trip.status === "changes_requested");
}

const lastAt = (trip: Pick<Trip, "statusHistory">, status: TripStatus) => [...trip.statusHistory].reverse().find((h) => h.status === status)?.at;

export function StatusTimeline({ trip, className }: { trip: Trip; className?: string }) {
  const steps = memberSteps(trip);
  const current = Math.max(0, steps.findIndex((s) => s.status === trip.status));
  const now = new Date().toISOString();
  return (
    <ol className={cn("relative", className)} aria-label="Trip status">
      {steps.map((s, i) => {
        const done = i < current;
        const isCurrent = i === current;
        const at = lastAt(trip, s.status);
        return (
          <li key={s.status} className="relative flex gap-4 pb-6 last:pb-0" aria-current={isCurrent ? "step" : undefined}>
            {i < steps.length - 1 && (
              <span aria-hidden className={cn("route-line route-line-y absolute top-7 bottom-1 left-[13px] w-0", done ? "opacity-100" : "opacity-40")} />
            )}
            <span
              aria-hidden
              className={cn(
                "relative z-1 flex size-7 shrink-0 items-center justify-center rounded-full border-2",
                done && "border-olive-600 bg-olive-600 text-white",
                isCurrent && "border-olive-600 bg-surface ring-4 ring-olive-100",
                !done && !isCurrent && "border-line-strong bg-paper",
              )}
            >
              {done ? <Check className="size-3.5" strokeWidth={2.5} /> : isCurrent ? <span className="size-2.5 rounded-full bg-olive-600" /> : null}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className={cn("text-base", isCurrent ? "font-semibold text-ink" : done ? "text-ink" : "text-ink-3")}>
                {s.label}
                <span className="sr-only">{done ? " (done)" : isCurrent ? " (current step)" : ""}</span>
              </p>
              {isCurrent && at && <p className="mt-0.5 text-sm text-ink-2">Last update {formatRelative(at, now).toLowerCase()}</p>}
              {done && at && <p className="mt-0.5 text-sm text-ink-3 tabular">{formatDate(at.slice(0, 10))}</p>}
            </div>
            {isCurrent && <Stamp tone="olive" className="self-start">Now</Stamp>}
          </li>
        );
      })}
    </ol>
  );
}

export function AdvisorCard({ name = ADVISOR.fullName, role = ADVISOR.role, meta, className }: { name?: string; role?: string; meta?: ReactNode; className?: string }) {
  const branded = useBranded();
  return (
    <div className={cn("flex items-center gap-3.5", className)}>
      <Avatar name={name} size={48} />
      <div className="min-w-0">
        <p className="truncate text-base font-semibold text-ink">{name}</p>
        <p className="truncate text-sm text-ink-2">{branded(role)}</p>
        {meta && <p className="truncate text-sm text-ink-3">{meta}</p>}
      </div>
    </div>
  );
}

// ---- Hotel links ----

/** The hotel's name, linked to its own page when there is one. */
export function HotelName({ hotel }: { hotel: { id: string; title: string; url?: string } }) {
  const url = hotelPageOf(hotel);
  if (!url) return <>{hotel.title}</>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-olive-700 underline decoration-olive-300 underline-offset-4 hover:decoration-olive-700">
      {hotel.title}
      <ExternalLink aria-hidden className="size-3.5 shrink-0" strokeWidth={1.75} />
      <span className="sr-only">(hotel website, opens in a new tab)</span>
    </a>
  );
}

function NoHotelPage({ tripId, advisor }: { tripId: string; advisor: string }) {
  return (
    <p className="mt-1 text-sm text-ink-3">
      No hotel page yet.{" "}
      <Link href={`/trips/${tripId}/messages`} className="font-medium text-olive-700 underline-offset-4 hover:underline">
        Ask {advisor} for it
      </Link>
    </p>
  );
}

// ---- Proposal options (M2, member HT / TR) ----

export const KIND_ICON: Record<OptionKind, typeof Plane> = { flight: Plane, hotel: BedDouble, car: CarFront, transfer: CarFront, bikes: Bike };
export const GROUP_TITLE: Record<OptionKind, string> = { flight: "Flight", hotel: "Hotel", car: "Car", transfer: "Transfer", bikes: "Bikes" };
export const TIER_LABEL = { luxury: "Luxury", mid: "Mid-range", budget: "Budget" } as const;

function priceLine(o: Option, nights: number) {
  if (o.unit === "night") return `${formatPrice(o.price, "night")} · ${formatPrice(o.price * nights)} total`;
  if (o.unit === "day") return formatPrice(o.price, "day");
  return `${formatPrice(o.price)} total`;
}

/**
 * Option card. `groupDecided` = another option of the same kind was chosen, so this one reads as “not chosen”.
 * Decisions save as you go; M2's [Send response] commits them to the advisor.
 */
export function OptionCard({
  tripId,
  option,
  nights,
  groupDecided,
  readOnly,
  advisor = ADVISOR.name,
  travelers,
}: {
  tripId: string;
  option: Option;
  nights: number;
  groupDecided?: boolean;
  readOnly?: boolean;
  advisor?: string;
  /** The trip's travelers: the card says whether the price covers all of them. */
  travelers?: { adults: number; children: number };
}) {
  const decide = useAction(memberService.decide);
  const [asking, setAsking] = useState(false);
  const Icon = KIND_ICON[option.kind];
  const dim = groupDecided && option.state === "pending";
  const covers = travelers ? coverage(option, travelers) : undefined;

  const run = async (state: Option["state"], note?: string) => {
    const ok = await decide.run(tripId, option.id, state, note);
    if (!ok) toast.error("We couldn't save that. Try again.");
    return ok;
  };

  return (
    <article
      aria-label={option.title}
      className={cn(
        "tile-wash tile-wash-auto flex flex-col overflow-hidden rounded-lg border bg-surface shadow-card transition-[border-color,opacity] duration-base sm:flex-row",
        option.state === "approved" ? "border-olive-600" : option.state === "changes_requested" ? "border-warning" : "border-line",
        dim && "opacity-60",
      )}
    >
      {option.photo ? (
        <div className="relative aspect-[2/1] shrink-0 bg-sunken sm:aspect-auto sm:w-44">
          <Photo src={option.photo} alt={option.photoAlt ?? ""} fill sizes="(min-width: 640px) 176px, 100vw" className="photo-grade object-cover" />
        </div>
      ) : (
        <div aria-hidden className="hidden w-16 shrink-0 items-start justify-center pt-5 sm:flex">
          <span className="flex size-10 items-center justify-center rounded-full bg-olive-100 text-olive-700">
            <Icon className="size-[18px]" strokeWidth={1.5} />
          </span>
        </div>
      )}
      <div className={cn("flex min-w-0 flex-1 flex-col gap-3 p-4", !option.photo && "sm:pl-0")}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-sans text-base font-semibold text-ink">{option.kind === "hotel" ? <HotelName hotel={option} /> : option.title}</h3>
            <p className="mt-0.5 text-sm text-ink-2">{option.subtitle}</p>
            {option.kind === "hotel" && !hotelPageOf(option) && <NoHotelPage tripId={tripId} advisor={advisor} />}
          </div>
          <StateStamp state={option.state} dim={!!dim} />
        </div>
        {(option.perks?.length || option.tier) && (
          <div className="flex flex-wrap gap-1.5">
            {option.tier && <Stamp tone="sand">{TIER_LABEL[option.tier]}</Stamp>}
            {option.perks?.map((p) => (
              <Stamp key={p} tone="sand">{p}</Stamp>
            ))}
          </div>
        )}
        {(covers || option.cancellation) && (
          <ul className="flex flex-col gap-1 text-sm text-ink-2">
            {covers &&
              (covers.ok ? (
                <li className="flex items-center gap-2">
                  <Users aria-hidden className="size-4 shrink-0 text-olive-600" strokeWidth={1.5} />
                  Covers {travelersLabel(option.covers!)}
                </li>
              ) : (
                <li>
                  <Stamp tone="warning" icon={<TriangleAlert aria-hidden className="size-3" strokeWidth={2} />}>
                    Covers {covers.covered} of {covers.needed} travelers
                  </Stamp>
                </li>
              ))}
            {option.cancellation && (
              <li className="flex items-center gap-2">
                <CalendarX2 aria-hidden className="size-4 shrink-0 text-ink-3" strokeWidth={1.5} />
                {option.cancellation}
              </li>
            )}
          </ul>
        )}
        {option.state === "changes_requested" && option.note && (
          <p className="flex gap-2 rounded-sm bg-warning-bg px-3 py-2 text-sm text-ink-2">
            <MessageSquareText aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" strokeWidth={1.75} />
            <span>
              <span className="sr-only">Your note: </span>“{option.note}”
            </span>
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
          <p className="text-base font-medium text-ink tabular">{priceLine(option, nights)}</p>
          {!readOnly &&
            (option.state === "pending" ? (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="ghost" onClick={() => setAsking(true)} disabled={decide.pending} aria-label={`Request changes to ${option.title}`}>
                  Request changes
                </Button>
                <Button size="sm" onClick={() => run("approved")} loading={decide.pending} aria-label={`${dim ? "Choose instead" : "Approve"}: ${option.title}`}>
                  {dim ? "Choose this instead" : "Approve"}
                </Button>
              </div>
            ) : (
              <Button size="sm" variant="ghost" icon={<Undo2 aria-hidden className="size-4" strokeWidth={1.75} />} onClick={() => run("pending")} loading={decide.pending} aria-label={`Change decision on ${option.title}`}>
                Change decision
              </Button>
            ))}
        </div>
      </div>
      <ChangesSheet
        open={asking}
        onClose={() => setAsking(false)}
        title={option.title}
        advisor={advisor}
        onSubmit={async (note) => {
          if (await run("changes_requested", note)) setAsking(false);
        }}
        pending={decide.pending}
      />
    </article>
  );
}

/** Request changes: a note is required (spec; open question 6 for Paz). */
function ChangesSheet({
  open,
  onClose,
  title,
  advisor,
  onSubmit,
  pending,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  advisor: string;
  onSubmit: (note: string) => void;
  pending: boolean;
}) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  // The modal dialog focuses its first control when it opens; move focus to the note right after.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => fieldRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [open]);
  const submit = () => {
    if (!note.trim()) return setError(`Tell ${advisor} what to change.`);
    onSubmit(note);
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Request changes"
      description={title}
      size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} loading={pending}>Request changes</Button>
        </div>
      }
    >
      <Textarea
        ref={fieldRef}
        label={`What should ${advisor} change?`}
        value={note}
        onChange={(e) => {
          setNote(e.target.value);
          if (error) setError(null);
        }}
        error={error}
        rows={4}
        maxLength={300}
        placeholder="For example: an automatic SUV, pick-up in the city instead of the airport."
      />
    </Sheet>
  );
}

/** The option's status stamp. When the traveler decides, the new stamp lands like a passport stamp:
 *  a little large and tilted, then pressed flat (220ms, no bounce). Nothing animates on first load. */
function StateStamp({ state, dim }: { state: Option["state"]; dim: boolean }) {
  const reduce = useReducedMotion();
  const key = state === "pending" && dim ? "dim" : state;
  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        key={key}
        className="shrink-0"
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.35, rotate: -8 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        exit={{ opacity: 0, transition: { duration: 0.1 } }}
        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      >
        {state === "approved" ? (
          <Stamp tone="olive" icon={<Check aria-hidden className="size-3" strokeWidth={2.5} />}>Approved</Stamp>
        ) : state === "changes_requested" ? (
          <Stamp tone="warning">Changes requested</Stamp>
        ) : dim ? (
          <Stamp tone="ink">Not chosen</Stamp>
        ) : (
          <Stamp tone="ink">Pending</Stamp>
        )}
      </motion.span>
    </AnimatePresence>
  );
}
