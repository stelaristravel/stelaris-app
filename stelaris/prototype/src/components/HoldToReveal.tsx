"use client";
// Hold to reveal (APP_HANDOFF §6, from the landing's Trust demo): a sensitive number stays masked until the
// traveler holds the button for 1s; it then shows for 3s and masks itself again. Holding is deliberate (a
// slow linear fill), letting go is quick (a 200ms snap back). Works with pointer, Space and Enter.
import { useEffect, useRef, useState } from "react";
import { Eye } from "lucide-react";
import { cn } from "@/lib/cn";

const HOLD_MS = 1000;
const SHOW_MS = 3000;

export function useHoldToReveal() {
  const [holding, setHolding] = useState(false);
  const [shown, setShown] = useState(false);
  const holdTimer = useRef<number>(0);
  const showTimer = useRef<number>(0);

  useEffect(() => () => {
    window.clearTimeout(holdTimer.current);
    window.clearTimeout(showTimer.current);
  }, []);

  const start = () => {
    if (shown || holding) return;
    setHolding(true);
    holdTimer.current = window.setTimeout(() => {
      setHolding(false);
      setShown(true);
      showTimer.current = window.setTimeout(() => setShown(false), SHOW_MS);
    }, HOLD_MS);
  };
  const cancel = () => {
    window.clearTimeout(holdTimer.current);
    setHolding(false);
  };
  return { holding, shown, start, cancel };
}

export function HoldToRevealButton({ hold, label = "Hold to show", className }: { hold: ReturnType<typeof useHoldToReveal>; label?: string; className?: string }) {
  const { holding, shown, start, cancel } = hold;
  return (
    <button
      type="button"
      data-holding={holding}
      aria-pressed={shown}
      aria-label={shown ? "Number shown for 3 seconds" : `${label} the full number`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        start();
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") cancel();
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        "hold-button relative inline-flex h-9 touch-none items-center gap-1.5 overflow-hidden rounded-full border border-line px-3 text-sm font-semibold text-olive-700 select-none transition-[scale,border-color] duration-fast ease-soft hover:border-line-strong active:scale-[.97]",
        shown && "border-olive-600",
        className,
      )}
    >
      {/* The fill grows left to right while held; the label sits above it, readable on both. */}
      <span aria-hidden className="hold-fill absolute inset-0 bg-olive-100" />
      <Eye aria-hidden className="relative size-4" strokeWidth={1.75} />
      <span className="relative">{shown ? "Showing" : label}</span>
    </button>
  );
}
