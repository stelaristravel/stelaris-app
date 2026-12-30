"use client";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { BRAND_NAME } from "@/lib/brand";
import { Photo } from "@/components/Photo";

/** The mark (BRAND §6): a four-point star in a fine ring. Placeholder until the final vector. The tab icon (app/icon.svg and favicon.ico) uses the same star. */
export function BrandMark({ size = 32, white, className }: { size?: number; white?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} fill="none" aria-hidden focusable="false" className={cn("shrink-0", white ? "text-white" : "text-olive-600", className)}>
      <circle cx="50" cy="50" r="46.2" stroke="currentColor" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
      <path d="M50 17C51.6 37 53 47 83 50C53 53 51.6 63 50 83C48.4 63 47 53 17 50C47 47 48.4 37 50 17Z" fill="currentColor" />
    </svg>
  );
}

/** App header: the mark (28–32px) and the name in Fraunces. */
export function BrandWordmark({ white, size = 32, className }: { white?: boolean; size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark size={size} white={white} />
      <span className={cn("font-display text-[1.375rem] leading-none tracking-[-0.02em]", white ? "text-white" : "text-ink")}>{BRAND_NAME}</span>
    </span>
  );
}

/** Sign-in, onboarding and legal pages: the mark over the name. */
export function BrandLockup({ white, width = 160, className }: { white?: boolean; width?: number; className?: string }) {
  return (
    <span role="img" aria-label={BRAND_NAME} className={cn("inline-flex flex-col items-center", className)} style={{ width, gap: width * 0.07 }}>
      <BrandMark size={Math.round(width * 0.4)} white={white} />
      <span aria-hidden className={cn("font-display leading-none tracking-[-0.02em]", white ? "text-white" : "text-ink")} style={{ fontSize: width * 0.2 }}>
        {BRAND_NAME}
      </span>
    </span>
  );
}

// Avatar: initials on sand until real photos exist (no posed stock portraits, BRAND §9).
export function Avatar({ name, size = 40, className }: { name: string; size?: number; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full bg-sand font-display text-olive-800", className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
    >
      {initials}
    </span>
  );
}

// Postcard photo (BRAND §3): a 6px surface mat, rounded-md, optional stamp over a corner.
export function Postcard({
  src,
  alt,
  className,
  imgClassName,
  stamp,
  sizes = "(min-width: 1024px) 40vw, 100vw",
  priority,
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  stamp?: ReactNode;
  sizes?: string;
  priority?: boolean;
}) {
  return (
    <figure className={cn("relative rounded-md border border-line bg-surface p-1.5", className)}>
      <div className={cn("relative h-full w-full overflow-hidden rounded-sm bg-sunken", imgClassName)}>
        <Photo src={src} alt={alt} fill sizes={sizes} loading={priority ? "eager" : undefined} fetchPriority={priority ? "high" : undefined} className="photo-grade object-cover" />
      </div>
      {stamp && <div className="absolute -top-2 right-3 rotate-[-4deg] rounded-[9px] bg-surface">{stamp}</div>}
    </figure>
  );
}
