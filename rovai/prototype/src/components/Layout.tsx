import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { TextReveal } from "@/components/TextReveal";

// Bento tile (BRAND §8): surface, 1px hairline, rounded-lg, soft resting shadow off the paper, 20–24px inside.
// Sunken tiles sit *in* the paper, so they get no shadow.
type TileTone = "surface" | "olive" | "sunken";
const tileTones: Record<TileTone, string> = {
  surface: "bg-surface border border-line shadow-card",
  olive: "bg-olive-700 text-white border border-olive-700 shadow-card-dark",
  sunken: "bg-sunken border border-transparent",
};

/** Soft watercolor tint behind a tile's content (globals.css .tile-wash-*), as on the landing.
 *  By default surface tiles cycle through the tints by position and olive tiles get the dark one;
 *  pass a tint to pin it, or "none" for a plain tile (forms, long lists). Sunken tiles stay plain. */
export type TileWash = "sand" | "olive" | "mist" | "clay" | "slate" | "dark";
const washClass = (tone: TileTone, wash?: TileWash | "none") => {
  if (wash === "none") return undefined;
  if (wash) return `tile-wash tile-wash-${wash}`;
  if (tone === "surface") return "tile-wash tile-wash-auto";
  if (tone === "olive") return "tile-wash tile-wash-dark";
  return undefined;
};

export function BentoTile({
  tone = "surface",
  wash,
  className,
  children,
  as: As = "section",
  ...rest
}: { tone?: TileTone; wash?: TileWash | "none"; as?: "section" | "div" | "article" } & Omit<ComponentProps<"section">, "ref">) {
  return (
    <As className={cn("rounded-lg p-5 lg:p-6", tileTones[tone], washClass(tone, wash), className)} {...rest}>
      {children}
    </As>
  );
}

/** A whole tile that navigates. On a pointer it lifts 6px with the slow "lux" glide (globals.css .lift);
 *  the hairline and shadow strengthen for everyone. Press scales it down a touch. */
export function BentoLink({
  tone = "surface",
  wash,
  className,
  children,
  ...rest
}: { tone?: TileTone; wash?: TileWash | "none" } & ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(
        "lift block rounded-lg p-5 active:scale-[.98] lg:p-6",
        tileTones[tone],
        washClass(tone, wash),
        tone === "olive" && "hover:bg-olive-800",
        className,
      )}
      {...rest}
    >
      {children}
    </Link>
  );
}

export function TileHeader({ title, action, className }: { title: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-4 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1", className)}>
      <TextReveal as="h2" mode="scroll" className="text-xl">
        {title}
      </TextReveal>
      {action}
    </div>
  );
}

// List row (BRAND §8): 56–64px, leading icon in a 36px olive-50 circle, trailing chevron.
type RowCommon = {
  icon?: ReactNode;
  iconTone?: "olive" | "warning" | "danger" | "info" | "sand";
  title: ReactNode;
  subtitle?: ReactNode;
  meta?: ReactNode;
  trailing?: ReactNode;
  chevron?: boolean;
  className?: string;
};

const iconTones = {
  olive: "bg-olive-50 text-olive-600",
  warning: "bg-warning-bg text-warning",
  danger: "bg-danger-bg text-danger",
  info: "bg-info-bg text-info",
  sand: "bg-sand text-olive-800",
};

function RowBody({ icon, iconTone = "olive", title, subtitle, meta, trailing, chevron }: RowCommon) {
  return (
    <>
      {icon && (
        <span aria-hidden className={cn("flex size-9 shrink-0 items-center justify-center rounded-full [&_svg]:size-[18px]", iconTones[iconTone])}>
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-medium text-ink">{title}</span>
        {subtitle && <span className="block truncate text-sm text-ink-3">{subtitle}</span>}
        {meta && <span className="mt-1 flex flex-wrap items-center gap-2">{meta}</span>}
      </span>
      {trailing}
      {chevron && <ChevronRight aria-hidden className="size-[18px] shrink-0 text-ink-3" strokeWidth={1.5} />}
    </>
  );
}

const rowClass = "flex min-h-16 w-full items-center gap-3.5 px-1 py-2.5 text-left";

export function ListRow(props: RowCommon & { href?: string; onClick?: () => void; external?: boolean }) {
  const { href, onClick, className, external } = props;
  if (href)
    return (
      <Link
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className={cn(rowClass, "rounded-md transition-colors duration-fast hover:bg-sunken/60", className)}
      >
        <RowBody chevron {...props} />
      </Link>
    );
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={cn(rowClass, "rounded-md transition-colors duration-fast hover:bg-sunken/60", className)}>
        <RowBody chevron {...props} />
      </button>
    );
  return (
    <div className={cn(rowClass, className)}>
      <RowBody {...props} />
    </div>
  );
}

/** Divided list container. */
export function RowList({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("divide-y divide-line", className)}>{children}</div>;
}

// Dashed route line (BRAND §3): the paper-plane path from the logo.
export function RouteLine({ direction = "x", className }: { direction?: "x" | "y"; className?: string }) {
  return <span aria-hidden className={cn("route-line block", direction === "x" ? "route-line-x h-0 w-full" : "route-line-y h-full w-0", className)} />;
}

// Stepper (BRAND §8): numbered circles joined by the dashed route line; done = olive fill + check.
export function Stepper({ steps, current, className }: { steps: string[]; current: number; className?: string }) {
  return (
    <ol className={cn("flex items-start", className)} aria-label={`Step ${current + 1} of ${steps.length}`}>
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="relative flex flex-1 flex-col items-center gap-1.5 text-center" aria-current={active ? "step" : undefined}>
            {i > 0 && <RouteLine className={cn("absolute top-4 right-1/2 w-[calc(100%-2.5rem)] -translate-x-5", done || active ? "" : "opacity-60")} />}
            <span
              className={cn(
                "relative z-[1] flex size-8 items-center justify-center rounded-full border text-sm font-semibold tabular transition-colors duration-base",
                done && "border-olive-600 bg-olive-600 text-white",
                active && "border-olive-600 bg-surface text-olive-700 ring-4 ring-olive-100",
                !done && !active && "border-line-strong bg-surface text-ink-3",
              )}
            >
              {done ? <Check aria-hidden className="size-4" strokeWidth={2.25} /> : i + 1}
              {done && <span className="sr-only">Done: </span>}
            </span>
            <span className={cn("text-xs", active ? "font-semibold text-ink" : "text-ink-3")}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Small uppercase mono label used sparingly inside tiles (BRAND §5: tiny eyebrow labels). */
export function MonoLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("font-mono text-[0.6875rem] tracking-[0.08em] text-ink-3 uppercase", className)}>{children}</span>;
}
