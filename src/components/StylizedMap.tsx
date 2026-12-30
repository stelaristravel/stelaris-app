"use client";
// Stylized SVG city map (PROTOTYPE_SPEC §7-D): paper land, a soft coast, a few streets, numbered olive pins
// and the dashed route line. Coordinates are 0–1. `draw` animates the route between the pins (G1).
// No map tiles: it's an illustration of the plan, not navigation.
import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";

export type MapPin = { x: number; y: number; label?: string; muted?: boolean };

const W = 400;
const H = 280;
const PAD = 28;

const px = (p: MapPin) => [PAD + p.x * (W - PAD * 2), PAD + p.y * (H - PAD * 2)] as const;

export function StylizedMap({
  pins,
  route = true,
  draw = false,
  loop = true,
  drawDuration = 2.2,
  className,
  label,
}: {
  pins: MapPin[];
  route?: boolean;
  draw?: boolean;
  /** Keep drawing back and forth (G1 "building your trip"); off = draw once (route-draw moment, I1 day switch). */
  loop?: boolean;
  drawDuration?: number;
  className?: string;
  label: string;
}) {
  const id = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  // Pins closer than a pin's width are nudged apart so every number stays readable.
  const points: (readonly [number, number])[] = [];
  for (const p of pins) {
    let [x, y] = px(p);
    for (let guard = 0; guard < 6 && points.some(([a, b]) => Math.hypot(a - x, b - y) < 26); guard++) {
      x += 22;
      y -= 8;
    }
    points.push([Math.min(W - 16, x), Math.max(16, y)] as const);
  }
  const path = points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const animate = draw && !reduce;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className={cn("block h-auto w-full rounded-lg border border-line bg-surface", className)}>
      <defs>
        <clipPath id={`clip-${id}`}>
          <rect width={W} height={H} rx="14" />
        </clipPath>
        {/* Dashes can't be drawn with pathLength directly, so a solid stroke reveals them through a mask. */}
        <mask id={`reveal-${id}`} maskUnits="userSpaceOnUse">
          <motion.path
            d={path}
            fill="none"
            stroke="white"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={animate ? { pathLength: 0 } : false}
            animate={{ pathLength: 1 }}
            transition={animate ? { duration: drawDuration, ease: [0.77, 0, 0.175, 1], ...(loop ? { repeat: Infinity, repeatType: "reverse", repeatDelay: 0.6 } : {}) } : { duration: 0 }}
          />
        </mask>
      </defs>
      <g clipPath={`url(#clip-${id})`}>
        <rect width={W} height={H} className="fill-paper" />
        {/* coast */}
        <path d="M0 214 C 70 196 118 236 182 226 S 300 188 400 206 L 400 280 L 0 280 Z" className="fill-olive-50" />
        <path d="M0 214 C 70 196 118 236 182 226 S 300 188 400 206" fill="none" className="stroke-olive-200" strokeWidth="1.5" />
        {/* streets */}
        <g fill="none" className="stroke-line" strokeWidth="1.25" strokeLinecap="round">
          <path d="M-10 70 C 90 58 170 92 260 74 S 360 46 410 58" />
          <path d="M-10 150 C 80 140 160 168 250 150 S 350 122 410 134" />
          <path d="M96 -10 C 104 60 86 130 104 220" />
          <path d="M228 -10 C 220 70 246 140 232 215" />
          <path d="M330 -10 C 338 50 316 120 340 200" />
        </g>
        {/* parks */}
        <rect x="140" y="96" width="58" height="34" rx="8" className="fill-olive-50" />
        <rect x="270" y="20" width="44" height="30" rx="8" className="fill-olive-50" />
      </g>

      {route && points.length > 1 && (
        <path
          d={path}
          fill="none"
          className="stroke-olive-600"
          strokeWidth="2"
          strokeDasharray="5 6"
          strokeLinecap="round"
          strokeLinejoin="round"
          mask={animate ? `url(#reveal-${id})` : undefined}
        />
      )}

      {points.map(([x, y], i) => {
        const pin = pins[i];
        return (
          <motion.g
            key={i}
            initial={animate ? { opacity: 0, scale: 0.9 } : false}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: animate ? (i / Math.max(1, points.length - 1)) * drawDuration * 0.9 : 0, type: "spring", duration: 0.4, bounce: 0 }}
            style={{ transformOrigin: `${x}px ${y}px`, transformBox: "view-box" }}
          >
            <circle cx={x} cy={y} r="13" className={pin.muted ? "fill-surface stroke-line-strong" : "fill-olive-600 stroke-surface"} strokeWidth="2.5" />
            <text x={x} y={y} dy="0.35em" textAnchor="middle" className={cn("font-sans text-[11px] font-semibold tabular", pin.muted ? "fill-ink-3" : "fill-white")}>
              {pin.label ?? i + 1}
            </text>
          </motion.g>
        );
      })}
    </svg>
  );
}
