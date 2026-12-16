"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Check } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { useSlide } from "@/lib/motion";

// Chip / filter (BRAND §8): rounded-full, hairline, h-8; selected = olive-600 + white.
// The visible box is 32px; the hit area is padded to 44px on touch (BRAND §12).
export function Chip({
  selected,
  onClick,
  children,
  icon,
  disabled,
  className,
}: {
  selected?: boolean;
  onClick?: () => void;
  children: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "group relative inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm whitespace-nowrap",
        "transition-[background-color,border-color,color,scale] duration-fast ease-soft active:scale-[.98] disabled:opacity-45",
        "before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-['']",
        selected ? "border-olive-600 bg-olive-600 text-white" : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink",
        className,
      )}
    >
      {selected ? <Check aria-hidden className="size-3.5" strokeWidth={2} /> : icon}
      {children}
    </button>
  );
}

/** Roving arrow-key focus for radio-like groups. */
function useArrowKeys<T extends string>(values: T[], value: T, onChange: (v: T) => void) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent) => {
    const i = values.indexOf(value);
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % values.length;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + values.length) % values.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = values.length - 1;
    if (next >= 0) {
      e.preventDefault();
      onChange(values[next]);
      refs.current[next]?.focus();
    }
  };
  return { refs, onKeyDown };
}

// Segmented control (BRAND §8): track sunken rounded-full; active = surface + hairline.
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  const { refs, onKeyDown } = useArrowKeys(options.map((o) => o.value), value, onChange);
  const pillId = useId();
  const slide = useSlide();
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className={cn("inline-flex rounded-full bg-sunken p-1", className)}>
      {options.map((o, i) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative h-9 flex-1 rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors duration-base ease-soft",
              active ? "text-ink" : "text-ink-2 hover:text-ink",
            )}
          >
            {/* The white pill slides to the chosen option instead of blinking between them. */}
            {active && (
              <motion.span
                aria-hidden
                layoutId={`${pillId}-pill`}
                transition={slide}
                className="absolute inset-0 rounded-full border border-line bg-surface shadow-card"
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Props for the panel under <Tabs idBase>: labelled by the active tab, reachable with Tab. */
export function tabPanelProps(idBase: string, value: string) {
  return { role: "tabpanel", id: `${idBase}-panel`, "aria-labelledby": `${idBase}-${value}`, tabIndex: 0 } as const;
}

// Tabs (BRAND §8): text tabs, 2px olive underline on the active tab.
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  idBase,
  className,
}: {
  tabs: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  /** Shared with tabPanelProps() so the panel and its tabs point at each other. */
  idBase?: string;
  className?: string;
}) {
  const { refs, onKeyDown } = useArrowKeys(tabs.map((t) => t.value), value, onChange);
  const slide = useSlide();
  const ownId = useId();
  const id = idBase ?? ownId;
  // When the row scrolls (phones), the cut-off side fades out so it's clear there are more tabs.
  const rowRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const update = () =>
      setEdges({ start: row.scrollLeft > 2, end: row.scrollLeft + row.clientWidth < row.scrollWidth - 2 });
    update();
    row.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(row);
    return () => {
      row.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [tabs.length]);
  const fade = `linear-gradient(to right, ${edges.start ? "transparent, black 2rem" : "black"}, ${edges.end ? "black calc(100% - 2rem), transparent" : "black"})`;
  return (
    <div
      ref={rowRef}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      style={edges.start || edges.end ? { maskImage: fade, WebkitMaskImage: fade } : undefined}
      className={cn("scrollbar-none flex gap-6 overflow-x-auto border-b border-line", className)}
    >
      {tabs.map((t, i) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={`${id}-${t.value}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={idBase ? `${id}-panel` : undefined}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.value)}
            className={cn(
              "relative -mb-px flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-fast",
              active ? "text-ink" : "text-ink-3 hover:text-ink-2",
            )}
          >
            {/* The olive underline glides from tab to tab. */}
            {active && <motion.span aria-hidden layoutId={`${id}-underline`} transition={slide} className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-olive-600" />}
            {t.label}
            {t.count !== undefined && <span className="text-xs text-ink-3 tabular">{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Counter with − / + for W3 travelers (min/max bound, announced). */
export function NumberStepper({
  label,
  value,
  onChange,
  min = 0,
  max = 12,
  hint,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  hint?: string;
}) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-4">
      <div>
        <p className="text-base font-medium text-ink">{label}</p>
        {hint && <p className="text-sm text-ink-3">{hint}</p>}
      </div>
      <div className="flex items-center gap-3">
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)} className="flex size-11 items-center justify-center rounded-full border border-line-strong text-ink-2 hover:bg-sunken disabled:opacity-40">
          −
        </button>
        <span className="w-6 text-center text-lg tabular" aria-live="polite">{value}</span>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)} className="flex size-11 items-center justify-center rounded-full border border-line-strong text-ink-2 hover:bg-sunken disabled:opacity-40">
          +
        </button>
      </div>
    </div>
  );
}
