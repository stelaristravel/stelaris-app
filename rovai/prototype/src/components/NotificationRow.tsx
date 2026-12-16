"use client";
// Notification row (N1, Home alerts): monochrome icon in a tinted circle, title, body,
// relative time and a clay unread dot (PROTOTYPE_SPEC §7-J). Tap → mark read → its link.
import { useRouter } from "next/navigation";
import { CircleCheck, CloudRain, FileText, IdCard, Luggage, MessageCircle, PlaneTakeoff, TriangleAlert, UserRound } from "lucide-react";
import type { AppNotification, NotificationKind } from "@/lib/types";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/cn";
import { notificationsService } from "@/services/notifications";
import { useBranded } from "@/store/brand";

const ICON: Record<NotificationKind, { icon: typeof Luggage; tone: string }> = {
  checkin: { icon: PlaneTakeoff, tone: "bg-olive-50 text-olive-600" },
  trip_reminder: { icon: Luggage, tone: "bg-olive-50 text-olive-600" },
  weather: { icon: CloudRain, tone: "bg-info-bg text-info" },
  doc_expiry: { icon: IdCard, tone: "bg-warning-bg text-warning" },
  advisory: { icon: TriangleAlert, tone: "bg-warning-bg text-warning" },
  proposal: { icon: FileText, tone: "bg-olive-50 text-olive-600" },
  booking_confirmed: { icon: CircleCheck, tone: "bg-olive-50 text-olive-600" },
  message: { icon: MessageCircle, tone: "bg-olive-50 text-olive-600" },
  account: { icon: UserRound, tone: "bg-sand text-olive-800" },
};

export function NotificationRow({ n, now, compact }: { n: AppNotification; now: string; compact?: boolean }) {
  const branded = useBranded();
  const router = useRouter();
  const { icon: Icon, tone } = ICON[n.kind];
  const open = () => {
    if (!n.read) void notificationsService.markRead(n.id);
    router.push(n.link);
  };
  return (
    <button
      type="button"
      onClick={open}
      className={cn("flex w-full items-start gap-3.5 rounded-md px-1 text-left transition-colors duration-fast hover:bg-sunken/60", compact ? "py-2.5" : "py-3.5")}
    >
      <span aria-hidden className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full", tone)}>
        <Icon className="size-[18px]" strokeWidth={1.5} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className={cn("text-base text-ink", !n.read && "font-semibold", compact && "truncate")}>{branded(n.title)}</span>
          <span className="shrink-0 text-xs text-ink-3 tabular">{formatRelative(n.at, now)}</span>
        </span>
        <span className={cn("mt-0.5 block text-sm text-ink-2", compact && "truncate")}>{branded(n.body)}</span>
      </span>
      <span className="mt-2 flex w-2 shrink-0 justify-center">
        {/* Home (compact) keeps clay for the bell only: one clay use per view (BRAND §4). */}
        {!n.read && !compact && <span className="size-2 rounded-full bg-clay" />}
        {!n.read && <span className="sr-only">Unread</span>}
      </span>
    </button>
  );
}
