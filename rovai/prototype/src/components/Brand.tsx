"use client";
import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useBrand, useBrandName, type BrandId } from "@/store/brand";
import { Photo } from "@/components/Photo";
import { RovaiCompass, StelarisMark } from "@/components/BrandMarks";

// Logo (BRAND §6). App header: the mark alone (28–32px) + the name in Fraunces.
// The marks are the landing's vector traces (BrandMarks.tsx). Without a forced brand, both render and
// CSS ([data-brand-only], globals.css) shows the active one, so the right mark is there from first paint.
// The full Rovai lockup on auth screens is still the temporary raster until Paz sends the vector.
export function BrandMark({ size = 32, white, brand, className }: { size?: number; white?: boolean; brand?: BrandId; className?: string }) {
  const tone = cn("shrink-0", white ? "text-white" : "text-olive-600", className);
  if (brand === "stelaris") return <StelarisMark size={size} className={tone} only={false} />;
  if (brand === "rovai") return <RovaiCompass size={size} className={tone} only={false} />;
  return (
    <>
      <RovaiCompass size={size} className={tone} />
      <StelarisMark size={size} className={tone} />
    </>
  );
}

export function BrandWordmark({ white, size = 32, className }: { white?: boolean; size?: number; className?: string }) {
  const name = useBrandName();
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark size={size} white={white} />
      <span className={cn("font-display text-[1.375rem] leading-none tracking-[-0.02em]", white ? "text-white" : "text-ink")}>{name}</span>
    </span>
  );
}

export function BrandLockup({ white, width = 160, className }: { white?: boolean; width?: number; className?: string }) {
  const brand = useBrand((s) => s.brand);
  if (brand === "stelaris") {
    return (
      <span role="img" aria-label="Stelaris" className={cn("inline-flex flex-col items-center", className)} style={{ width, gap: width * 0.07 }}>
        <BrandMark brand="stelaris" size={Math.round(width * 0.4)} white={white} />
        <span aria-hidden className={cn("font-display leading-none tracking-[-0.02em]", white ? "text-white" : "text-ink")} style={{ fontSize: width * 0.2 }}>
          Stelaris
        </span>
      </span>
    );
  }
  return (
    <Image
      src={white ? "/brand/rovai-logo-white.png" : "/brand/rovai-logo-olive.png"}
      alt="Rovai"
      width={668}
      height={628}
      loading="eager"
      fetchPriority="high"
      className={className}
      style={{ width, height: "auto" }}
    />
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
