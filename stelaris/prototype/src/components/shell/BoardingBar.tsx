"use client";
// Flight day, until the flight leaves: the boarding pass one tap away from every screen. It's the way in that
// always works, whether or not the phone can show the pass as a notification.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Plane } from "lucide-react";
import { flightToday } from "@/lib/travel";
import { useNowTime, useToday } from "@/screens/_shared/hooks";
import { useDb } from "@/store/db";

export function BoardingBar() {
  const pathname = usePathname();
  const today = useToday();
  const now = useNowTime();
  const uid = useDb((s) => s.sessionUserId);
  const trips = useDb((s) => s.trips);
  const docs = useDb((s) => s.docs);
  const flight = flightToday(trips.filter((t) => t.ownerId === uid), docs.filter((d) => d.ownerId === uid), today, now);
  // Home has its own check-in banner, and the pass itself needs no link to it.
  if (!flight || pathname === "/" || pathname === `/wallet/${flight.doc.id}`) return null;
  const m = flight.doc.meta ?? {};
  return (
    <Link
      href={`/wallet/${flight.doc.id}?gate=1`}
      className="mb-4 flex min-h-12 items-center gap-3 rounded-md bg-olive-700 px-4 py-2 text-sm text-white transition-[scale] duration-fast ease-soft active:scale-[.98]"
    >
      <Plane aria-hidden className="size-[18px] shrink-0" strokeWidth={1.5} />
      <span className="min-w-0 flex-1">
        <span className="font-semibold">Boarding pass</span> <span className="font-mono">{flight.code}</span>
        <span className="text-white/80">{[m.Boarding && ` · Boarding ${m.Boarding}`, m.Gate && ` · Gate ${m.Gate}`].filter(Boolean).join("")}</span>
      </span>
      <ArrowRight aria-hidden className="size-4 shrink-0" strokeWidth={2} />
    </Link>
  );
}
