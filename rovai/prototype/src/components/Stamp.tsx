import type { ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import type { AdvisoryLevel, TripStatus } from "@/lib/types";
import { cn } from "@/lib/cn";

// Passport stamp (BRAND §3, §8): mono uppercase, outlined. Used for statuses, tags and plan badges.
// Color never carries meaning alone (BRAND §12): stamps always say what they mean in words.
export type StampTone = "olive" | "ink" | "warning" | "danger" | "info" | "sand" | "inverse";

const tones: Record<StampTone, string> = {
  olive: "text-olive-700",
  ink: "text-ink-2",
  warning: "text-warning bg-warning-bg border-transparent!",
  danger: "text-danger bg-danger-bg border-transparent!",
  info: "text-info bg-info-bg border-transparent!",
  sand: "text-olive-800 bg-sand border-transparent!",
  inverse: "text-white",
};

export function Stamp({ tone = "olive", icon, children, className }: { tone?: StampTone; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cn("stamp max-w-full", tones[tone], className)}>
      {icon}
      {children}
    </span>
  );
}

// Advisory tag: the level color marks the border and icon; the words carry the meaning.
// Text stays ink so level 3 (clay) never becomes small clay text (BRAND §4).
const advisoryColor: Record<AdvisoryLevel, string> = {
  1: "border-advisory-1 [&_svg]:text-advisory-1",
  2: "border-advisory-2 [&_svg]:text-advisory-2",
  3: "border-advisory-3 [&_svg]:text-advisory-3",
  4: "border-advisory-4 [&_svg]:text-advisory-4 bg-danger-bg",
};

export const ADVISORY_SHORT: Record<AdvisoryLevel, string> = {
  1: "Normal precautions",
  2: "Increased caution",
  3: "Reconsider travel",
  4: "Do not travel",
};

export function AdvisoryStamp({ level, long, className }: { level: AdvisoryLevel; long?: boolean; className?: string }) {
  return (
    <span className={cn("stamp max-w-full text-ink", advisoryColor[level], className)}>
      <TriangleAlert aria-hidden className="size-3" strokeWidth={2} />
      {long ? `Level ${level} · ${ADVISORY_SHORT[level]}` : `Level ${level}`}
    </span>
  );
}

const STATUS_LABEL: Record<TripStatus, string> = {
  draft: "Draft",
  planned: "Planned",
  request_received: "Request received",
  planning: "Planning",
  ready_for_review: "Ready for review",
  changes_requested: "Changes requested",
  booking: "Booking",
  confirmed: "Confirmed",
  traveling: "Traveling",
  completed: "Completed",
};

const STATUS_TONE: Record<TripStatus, StampTone> = {
  draft: "ink",
  planned: "olive",
  request_received: "info",
  planning: "info",
  ready_for_review: "warning",
  changes_requested: "warning",
  booking: "info",
  confirmed: "olive",
  traveling: "sand",
  completed: "ink",
};

export function StatusStamp({ status, className }: { status: TripStatus; className?: string }) {
  return (
    <Stamp tone={STATUS_TONE[status]} className={className}>
      {STATUS_LABEL[status]}
    </Stamp>
  );
}

export const statusLabel = (s: TripStatus) => STATUS_LABEL[s];
