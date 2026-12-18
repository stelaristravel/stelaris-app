// Brand marks, copied from the landing v1.1 (landing/src/components/RovaiMark.tsx, APP_HANDOFF §3.4).
// Both are inline vector traces (INTERIM until Paz's vectors). With `only` (default) each carries
// data-brand-only, so <BrandMark> can render both and CSS shows the active brand's: no flash, no hydration gap.
// Color comes from currentColor: olive-600 on light backgrounds, white on dark ones.
type MarkProps = {
  size?: number
  className?: string
  /** Accessible name. Omit when the mark sits next to the visible brand name. */
  title?: string
  /** Tag with data-brand-only so CSS hides it under the other brand. Off for previews of a specific brand. */
  only?: boolean
}

/** Stelaris (alternate proposal): a four-point star in a fine ring. PLACEHOLDER trace. */
export function StelarisMark({ size = 32, className = "text-olive-600", title, only = true }: MarkProps) {
  const labelled = Boolean(title)
  return (
    <svg
      data-brand-only={only ? "stelaris" : undefined}
      viewBox="0 0 100 100"
      width={size}
      height={size}
      fill="none"
      className={className}
      role={labelled ? "img" : undefined}
      aria-hidden={labelled ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      <circle cx="50" cy="50" r="46.2" stroke="currentColor" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
      <path d="M50 17C51.6 37 53 47 83 50C53 53 51.6 63 50 83C48.4 63 47 53 17 50C47 47 48.4 37 50 17Z" fill="currentColor" />
    </svg>
  )
}

/** Rovai: compass rose with a location pin inside a fine ring (BRAND §6). INTERIM trace of the raster. */
export function RovaiCompass({ size = 32, className = "text-olive-600", title, only = true }: MarkProps) {
  const labelled = Boolean(title)
  return (
    <svg
      data-brand-only={only ? "rovai" : undefined}
      viewBox="0 0 100 100"
      width={size}
      height={size}
      fill="none"
      className={className}
      role={labelled ? "img" : undefined}
      aria-hidden={labelled ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      <circle cx="50" cy="50" r="46.2" stroke="currentColor" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
      <path
        d="M93.6 50H98.8M50 93.6V98.8M6.4 50H1.2M50 6.4V1.2M81.82 81.82L83.45 83.45M18.18 81.82L16.55 83.45M18.18 18.18L16.55 16.55M81.82 18.18L83.45 16.55"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M86.5 50L56.4 54V46ZM13.5 50L43.6 46V54ZM50 86.5L46 56.4H54ZM74.04 25.96L58.34 44.91L55.09 41.66ZM25.96 25.96L44.91 41.66L41.66 44.91ZM74.04 74.04L55.09 58.34L58.34 55.09ZM25.96 74.04L41.66 55.09L44.91 58.34Z"
        fill="currentColor"
      />
      <circle cx="50" cy="50" r="4.3" stroke="currentColor" strokeWidth="2.6" />
      <path
        d="M50 45.2L40.85 28.24A10.4 10.4 0 1 1 59.15 28.24ZM50 18.9A4.4 4.4 0 1 0 50 27.7A4.4 4.4 0 1 0 50 18.9Z"
        fill="currentColor"
        fillRule="evenodd"
      />
    </svg>
  )
}
