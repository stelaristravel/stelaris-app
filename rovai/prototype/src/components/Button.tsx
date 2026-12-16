import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/cn";

// Buttons per BRAND §8. Height 44 mobile / 40 desktop, rounded-md, weight 600, press scale .98.
export type ButtonVariant = "primary" | "secondary" | "ghost" | "ghost-destructive" | "destructive" | "destructive-solid" | "inverse";
export type ButtonSize = "md" | "sm";

const base =
  "relative inline-flex items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap select-none " +
  "transition-[background-color,border-color,color,scale,box-shadow] duration-fast ease-soft active:scale-[.98] " +
  "disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-olive-600 text-white shadow-button hover:bg-olive-700 hover:shadow-button-hover active:bg-olive-800 active:shadow-button-pressed",
  secondary: "bg-surface border border-line-strong text-ink shadow-button-quiet hover:bg-sunken",
  ghost: "text-olive-600 hover:bg-olive-50",
  "ghost-destructive": "text-danger hover:bg-danger-bg",
  destructive: "border border-danger/40 text-danger hover:bg-danger-bg",
  "destructive-solid": "bg-danger text-white shadow-button hover:brightness-95 active:shadow-button-pressed",
  inverse: "bg-surface text-olive-700 shadow-button hover:bg-olive-50 active:shadow-button-pressed",
};

const sizes: Record<ButtonSize, string> = {
  md: "h-11 lg:h-10 px-5 text-base lg:text-sm",
  sm: "hit-44 h-9 px-3.5 text-sm", // 36px to look at, 44px to hit
};

type Common = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  iconEnd?: ReactNode;
};

export function buttonClass({ variant = "primary", size = "md", block }: Common = {}) {
  return cn(base, variants[variant], sizes[size], block && "w-full");
}

export function Button({
  variant,
  size,
  block,
  loading,
  icon,
  iconEnd,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: Common & ComponentProps<"button">) {
  return (
    <button
      type={type}
      className={cn(buttonClass({ variant, size, block }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <LoaderCircle aria-hidden className="size-[18px] animate-spin motion-reduce:animate-none" strokeWidth={1.75} /> : icon}
      <span className={cn(loading && "opacity-90")}>{children}</span>
      {!loading && iconEnd}
    </button>
  );
}

export function ButtonLink({
  variant,
  size,
  block,
  icon,
  iconEnd,
  className,
  children,
  external,
  ...rest
}: Common & ComponentProps<typeof Link> & { external?: boolean }) {
  const ext = external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return (
    <Link className={cn(buttonClass({ variant, size, block }), className)} {...ext} {...rest}>
      {icon}
      <span>{children}</span>
      {iconEnd}
    </Link>
  );
}

/** Icon button: 44px on mobile, 40px on desktop, rounded-full, ghost style. Always labeled. */
export function IconButton({
  label,
  children,
  className,
  dot,
  tone = "ghost",
  type = "button",
  ...rest
}: ComponentProps<"button"> & { label: string; dot?: boolean; tone?: "ghost" | "surface" | "inverse" }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "relative inline-flex size-11 shrink-0 items-center justify-center rounded-full lg:size-10",
        "transition-[background-color,scale] duration-fast ease-soft active:scale-[.98] disabled:opacity-45",
        tone === "ghost" && "text-ink-2 hover:bg-olive-50 hover:text-olive-700",
        tone === "surface" && "border border-line bg-surface text-ink-2 hover:border-line-strong",
        tone === "inverse" && "text-white hover:bg-white/10",
        className,
      )}
      {...rest}
    >
      {children}
      {dot && <span aria-hidden className="absolute top-2.5 right-2.5 size-2 rounded-full bg-clay ring-2 ring-surface" />}
    </button>
  );
}
