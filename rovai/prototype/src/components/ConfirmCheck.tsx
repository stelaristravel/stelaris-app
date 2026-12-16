import { cn } from "@/lib/cn";

/**
 * The confirmation mark: an olive disc that settles in and a tick that draws itself (globals.css,
 * .confirm-ring / .confirm-tick). Used by success toasts and any "it's done" moment.
 * Remount it (change its key) to play it again. Decorative: the words next to it carry the meaning.
 */
export function ConfirmCheck({ size = "md", className }: { size?: "md" | "lg"; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "confirm-ring inline-grid shrink-0 place-items-center rounded-full bg-olive-200 text-olive-800",
        size === "md" ? "size-5" : "size-12",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" fill="none" className={size === "md" ? "size-3.5" : "size-7"}>
        <path
          className="confirm-tick"
          pathLength={1}
          d="M5.5 12.5l4.25 4.25L18.5 8"
          stroke="currentColor"
          strokeWidth={size === "md" ? 3 : 2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
