// External partner link (HT, TR, T2 › Bookings): opens in a new tab and says so (PROTOTYPE_SPEC §7-E).
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/cn";

export function PartnerLink({ href, label, className }: { href: string; label: string; className?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-sm font-semibold text-ink transition-colors duration-fast hover:bg-sunken lg:h-10",
        className,
      )}
    >
      {label}
      <ExternalLink aria-hidden className="size-3.5 text-ink-3" strokeWidth={1.75} />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
