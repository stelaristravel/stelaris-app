import type { ReactNode } from "react";
import { CircleAlert, Info, TriangleAlert, WifiOff, CircleCheck } from "lucide-react";
import { cn } from "@/lib/cn";
import { Illustration, type IllustrationName } from "./Illustration";
import { Button } from "./Button";

// Empty state (BRAND §8): Fraunces title + one line + one primary action + a small line illustration.
export function EmptyState({
  title,
  body,
  action,
  illustration = "route",
  className,
  compact,
}: {
  title: string;
  body?: ReactNode;
  action?: ReactNode;
  illustration?: IllustrationName | null;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex flex-col items-center text-center", compact ? "gap-2 py-6" : "gap-3 py-10", className)}>
      {illustration && <Illustration name={illustration} className={compact ? "h-16" : "h-24"} />}
      <h2 className={cn("text-balance", compact ? "text-xl" : "text-2xl")}>{title}</h2>
      {body && <p className="max-w-[34ch] text-sm text-ink-2">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Generic error (§7-L): what happened + what to do next. */
export function ErrorState({
  title = "Something went wrong.",
  body,
  onRetry,
  retryLabel = "Try again",
  secondary,
  className,
}: {
  title?: string;
  body?: ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
  secondary?: ReactNode;
  className?: string;
}) {
  return (
    <div role="alert" className={cn("flex flex-col items-center gap-3 py-10 text-center", className)}>
      <span className="flex size-12 items-center justify-center rounded-full bg-danger-bg text-danger">
        <CircleAlert aria-hidden className="size-6" strokeWidth={1.5} />
      </span>
      <h2 className="text-xl">{title}</h2>
      {body && <p className="max-w-[36ch] text-sm text-ink-2">{body}</p>}
      <div className="mt-1 flex flex-wrap justify-center gap-2">
        {onRetry && <Button onClick={onRetry}>{retryLabel}</Button>}
        {secondary}
      </div>
    </div>
  );
}

// Skeleton (BRAND §8): sunken blocks with a soft shimmer that respects reduced motion.
export function Skeleton({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("relative block overflow-hidden rounded-md bg-sunken", className)}>
      <span className="absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-surface/70 to-transparent motion-safe:animate-shimmer" />
    </span>
  );
}

/** Screen-level loading: announced once, shapes stand in for content. */
export function LoadingBlock({ label = "Loading", children }: { label?: string; children: ReactNode }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}…</span>
      {children}
    </div>
  );
}

// Banner: inline notice with icon + words (never color alone).
type BannerTone = "info" | "warning" | "danger" | "success" | "offline";
const bannerTone: Record<BannerTone, { cls: string; icon: ReactNode }> = {
  info: { cls: "bg-info-bg text-info", icon: <Info className="size-[18px]" strokeWidth={1.75} /> },
  warning: { cls: "bg-warning-bg text-warning", icon: <TriangleAlert className="size-[18px]" strokeWidth={1.75} /> },
  danger: { cls: "bg-danger-bg text-danger", icon: <CircleAlert className="size-[18px]" strokeWidth={1.75} /> },
  success: { cls: "bg-olive-100 text-olive-700", icon: <CircleCheck className="size-[18px]" strokeWidth={1.75} /> },
  offline: { cls: "bg-ink text-white", icon: <WifiOff className="size-[18px]" strokeWidth={1.75} /> },
};

export function Banner({
  tone = "info",
  title,
  children,
  action,
  className,
  role,
}: {
  tone?: BannerTone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
  role?: "status" | "alert";
}) {
  const t = bannerTone[tone];
  return (
    <div role={role} className={cn("flex items-start gap-3 rounded-md px-4 py-3 text-sm", t.cls, className)}>
      <span aria-hidden className="mt-px shrink-0">{t.icon}</span>
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(tone === "offline" ? "text-white/85" : "text-ink-2")}>{children}</div>}
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  );
}
