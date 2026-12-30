"use client";
// Shared wallet pieces (PROTOTYPE_SPEC §7-I): type icons, rows, expiry rules, the S8 passport check.
import Link from "next/link";
import type React from "react";
import { BedDouble, FileText, HeartPulse, IdCard, Plane, ShieldCheck, Star, Stamp as StampIcon, Syringe } from "lucide-react";
import type { WalletDoc, WalletDocType } from "@/lib/types";
import type { TripWithDestination } from "@/services/trips";
import { addDays, formatDate, formatMonthYear } from "@/lib/format";
import { cn } from "@/lib/cn";
import { ME, personKey, travelsOn, type People } from "@/lib/people";
import { Stamp } from "@/components/Stamp";
import { ChevronRight } from "lucide-react";

export const DOC_ICON: Record<WalletDocType, typeof FileText> = {
  passport: IdCard,
  visa: StampIcon,
  id: ShieldCheck,
  boarding_pass: Plane,
  booking: BedDouble,
  insurance: HeartPulse,
  vaccine: Syringe,
  loyalty: Star,
  other: FileText,
};

/** Tinted circle per family (BRAND §8: tint, not a new color). */
const TONE: Record<WalletDocType, string> = {
  passport: "bg-olive-100 text-olive-700",
  visa: "bg-olive-100 text-olive-700",
  id: "bg-olive-100 text-olive-700",
  boarding_pass: "bg-info-bg text-info",
  booking: "bg-info-bg text-info",
  insurance: "bg-sand text-olive-800",
  vaccine: "bg-sand text-olive-800",
  loyalty: "bg-sand text-olive-800",
  other: "bg-sunken text-ink-2 ring-1 ring-line",
};

export const DOC_TYPES: { value: WalletDocType; label: string }[] = [
  { value: "passport", label: "Passport" },
  { value: "visa", label: "Visa" },
  { value: "id", label: "ID card" },
  { value: "boarding_pass", label: "Boarding pass" },
  { value: "booking", label: "Booking" },
  { value: "insurance", label: "Insurance" },
  { value: "vaccine", label: "Vaccination" },
  { value: "loyalty", label: "Loyalty" },
  { value: "other", label: "Other" },
];
export const docTypeLabel = (t: WalletDocType) => DOC_TYPES.find((d) => d.value === t)?.label ?? "Document";

/** Brief [A]: “expiring soon” = within 6 months of today. */
export const SOON_DAYS = 182;
export type ExpiryState = "expired" | "soon" | "ok" | "none";
export function expiryState(doc: Pick<WalletDoc, "expiresAt">, today: string): ExpiryState {
  if (!doc.expiresAt) return "none";
  if (doc.expiresAt < today) return "expired";
  if (doc.expiresAt <= addDays(today, SOON_DAYS)) return "soon";
  return "ok";
}

/** Documents a traveler has to carry and that can run out mid-trip (bookings and loyalty cards don't). */
const TRAVEL_DOCS: WalletDocType[] = ["passport", "visa", "id", "insurance"];

export type TripDocProblem = {
  doc: WalletDoc;
  trip: TripWithDestination;
  /** passport: valid < 6 months after return · expires: runs out before the traveler is back */
  reason: "passport" | "expires";
};

/**
 * Every travel document checked against every upcoming trip (not just "today + 6 months"): a passport must be
 * valid 6 months past the return date (S8); a visa, ID or insurance must still be valid on the day you're back.
 * One entry per document, for the first trip it fails. A companion's document only counts on trips they're on.
 */
export function tripDocProblems(docs: WalletDoc[], trips: TripWithDestination[], today: string, people: People): TripDocProblem[] {
  const upcoming = trips
    .filter((t) => t.endDate >= today && t.status !== "completed")
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const out: TripDocProblem[] = [];
  for (const doc of docs) {
    if (!doc.expiresAt || !TRAVEL_DOCS.includes(doc.type)) continue;
    if (doc.type === "passport") {
      const trip = upcoming.find((t) => travelsOn(doc, t, people) && doc.expiresAt! < addDays(t.endDate, SOON_DAYS + 1));
      if (trip) out.push({ doc, trip, reason: "passport" });
    } else {
      const trip = upcoming.find((t) => travelsOn(doc, t, people) && doc.expiresAt! < t.endDate);
      if (trip) out.push({ doc, trip, reason: "expires" });
    }
  }
  return out;
}

/** One sentence that names the document, the date and the trip. */
export function problemSentence(p: TripDocProblem, people: People) {
  const mine = personKey(p.doc, people) === ME;
  const whose = mine ? "Your" : `${p.doc.holder}'s`;
  const city = p.trip.destination.city;
  return p.reason === "passport"
    ? `${whose} passport expires ${formatMonthYear(p.doc.expiresAt!)}, less than 6 months after your ${city} trip (back ${formatDate(p.trip.endDate)}). Some countries won't let you in.`
    : `${whose} ${p.doc.title} expires ${formatDate(p.doc.expiresAt!)}, before you're back from ${city} (${formatDate(p.trip.endDate)}).`;
}

export function DocIcon({ type, size = "md", className }: { type: WalletDocType; size?: "md" | "lg"; className?: string }) {
  const Icon = DOC_ICON[type];
  return (
    <span aria-hidden className={cn("flex shrink-0 items-center justify-center rounded-full", size === "lg" ? "size-14 [&_svg]:size-6" : "size-10 [&_svg]:size-[18px]", TONE[type], className)}>
      <Icon strokeWidth={1.5} />
    </span>
  );
}

export function ExpiryStamp({ state, expiresAt }: { state: ExpiryState; expiresAt?: string }) {
  if (state === "expired") return <Stamp tone="danger">Expired</Stamp>;
  if (state === "soon" && expiresAt) return <Stamp tone="warning">{`Expires ${formatMonthYear(expiresAt)}`}</Stamp>;
  return null;
}

/** WL1 row: icon, title, holder (when it differs from the folder's name), masked number (mono), expiry, trip chip, warning stamp. */
export function DocRow({ doc, today, tripName, warn, folderName }: { doc: WalletDoc; today: string; tripName?: string; warn?: boolean; folderName?: string }) {
  const state = expiryState(doc, today);
  return (
    <Link href={`/wallet/${doc.id}`} className="flex min-h-18 items-center gap-3.5 rounded-md px-1 py-3 transition-colors duration-fast hover:bg-sunken/60">
      <DocIcon type={doc.type} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate text-base font-medium text-ink">{doc.title}</span>
          <span className="max-w-[45%] truncate font-mono text-sm text-ink-2">{doc.number}</span>
        </span>
        <span className="mt-0.5 block truncate text-sm text-ink-3">
          {[doc.holder !== folderName && doc.holder, doc.expiresAt && `${state === "expired" ? "Expired" : "Expires"} ${formatDate(doc.expiresAt)}`].filter(Boolean).join(" · ")}
        </span>
        {(tripName || warn || state === "soon" || state === "expired") && (
          <span className="mt-1.5 flex flex-wrap items-center gap-2">
            {(warn || state === "soon" || state === "expired") && <ExpiryStamp state={state === "ok" ? "soon" : state} expiresAt={doc.expiresAt} />}
            {tripName && <Stamp tone="sand" icon={<Plane aria-hidden className="size-3" strokeWidth={1.75} />}>{tripName}</Stamp>}
          </span>
        )}
      </span>
      <ChevronRight aria-hidden className="size-[18px] shrink-0 text-ink-3" strokeWidth={1.5} />
    </Link>
  );
}

/**
 * Document thumbnail (WL2 reading, WL3, WL4). A real image preview when the traveler picked one; otherwise a quiet
 * paper card in the document's shape: icon band, field lines and, for IDs, the mono machine-readable zone.
 */
export function DocThumb({
  type,
  previewUrl,
  label,
  className,
  children,
}: {
  type: WalletDocType | null;
  previewUrl?: string;
  label: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const t = type ?? "other";
  const isId = t === "passport" || t === "visa" || t === "id";
  return (
    <div role="img" aria-label={label} className={cn("relative aspect-[1.42] w-full overflow-hidden rounded-md border border-line bg-surface shadow-lift", className)}>
      {previewUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- local blob preview, never optimized
        <img src={previewUrl} alt="" className="absolute inset-0 size-full object-cover" />
      ) : (
        <div aria-hidden className="absolute inset-0 flex flex-col p-[7%]">
          <div className="flex items-center gap-[5%]">
            <DocIcon type={t} className="size-auto! aspect-square w-[15%]! [&_svg]:size-1/2!" />
            <div className="grid grid-cols-1 flex-1 gap-[6px]">
              <span className="h-2 w-3/5 rounded-full bg-ink/15" />
              <span className="h-1.5 w-2/5 rounded-full bg-ink/10" />
            </div>
          </div>
          <div className="mt-[7%] grid flex-1 grid-cols-[30%_1fr] gap-[6%]">
            {isId ? <span className="rounded-sm bg-sunken" /> : <span className="col-span-2 hidden" />}
            <div className={cn("grid grid-cols-1 content-start gap-[9px]", !isId && "col-span-2")}>
              {[70, 50, 62, 40].map((w) => (
                <span key={w} className="h-1.5 rounded-full bg-ink/10" style={{ width: `${w}%` }} />
              ))}
            </div>
          </div>
          {isId && (
            <p className="mt-[5%] truncate font-mono text-[clamp(7px,1.6cqw,10px)] leading-tight tracking-[0.12em] text-ink-3">
              {"P<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<"}
            </p>
          )}
        </div>
      )}
      {children}
    </div>
  );
}

/** Where saving a new document lands: the trip's Documents tab when added from a trip [A], else WL1. */
export const savedHref = (tripId?: string) => (tripId ? `/trips/${tripId}?tab=documents` : "/wallet");
