import { cn } from "@/lib/cn";

// Small line illustrations for empty states (BRAND §9): olive, 1.5px stroke, sparse,
// built from clean geometric strokes (no sketch effects). Dashed route lines echo the logo.
export type IllustrationName = "route" | "suitcase" | "passport" | "bell" | "map" | "compass";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function Illustration({ name, className }: { name: IllustrationName; className?: string }) {
  return (
    <svg viewBox="0 0 120 80" aria-hidden className={cn("w-auto text-olive-500", className)}>
      {name === "route" && (
        <g {...S}>
          <circle cx="22" cy="58" r="4" />
          <path d="M26 56c18-10 26 6 42-6s16-22 28-24" strokeDasharray="3 5" />
          <path d="M96 14c-6 0-11 5-11 11 0 8 11 18 11 18s11-10 11-18c0-6-5-11-11-11z" />
          <circle cx="96" cy="25" r="3.5" />
        </g>
      )}
      {name === "suitcase" && (
        <g {...S}>
          <rect x="38" y="24" width="44" height="40" rx="6" />
          <path d="M50 24v-6a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v6" />
          <path d="M38 40h44" />
          <circle cx="46" cy="68" r="2.5" />
          <circle cx="74" cy="68" r="2.5" />
          <path d="M14 68h12M94 68h12" strokeDasharray="3 5" />
        </g>
      )}
      {name === "passport" && (
        <g {...S}>
          <rect x="40" y="12" width="40" height="56" rx="5" />
          <circle cx="60" cy="36" r="10" />
          <path d="M50 36h20M60 26c-4 5-4 15 0 20M60 26c4 5 4 15 0 20" />
          <path d="M50 56h20" />
          <path d="M14 40h16M90 40h16" strokeDasharray="3 5" />
        </g>
      )}
      {name === "bell" && (
        <g {...S}>
          <path d="M46 52V38a14 14 0 0 1 28 0v14l5 6H41z" />
          <path d="M55 62a5 5 0 0 0 10 0" />
          <path d="M60 18v6" />
          <path d="M18 58h14M88 58h14" strokeDasharray="3 5" />
        </g>
      )}
      {name === "map" && (
        <g {...S}>
          <path d="M22 18l24-6 28 8 24-6v50l-24 6-28-8-24 6z" />
          <path d="M46 12v50M74 20v50" />
          <path d="M32 48c8-4 12 6 22 0s14-14 26-10" strokeDasharray="3 4" />
        </g>
      )}
      {name === "compass" && (
        <g {...S}>
          <circle cx="60" cy="40" r="26" />
          <circle cx="60" cy="40" r="20" />
          <path d="M60 22l4 14 14 4-14 4-4 14-4-14-14-4 14-4z" />
          <path d="M12 40h14M94 40h14" strokeDasharray="3 5" />
        </g>
      )}
    </svg>
  );
}
