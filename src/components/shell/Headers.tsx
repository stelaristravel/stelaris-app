"use client";
// Screen headers (PROTOTYPE_SPEC §3). Tab screens: mark + "Rovai" and the bell (clay dot when unread).
// Inner screens: back arrow · title · optional action on the right.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Bell } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useUnreadCount } from "@/services/session";
import { BrandWordmark } from "../Brand";
import { IconButton } from "../Button";
import { useBrandName } from "@/store/brand";
import { TextReveal } from "../TextReveal";

export function BellButton({ className }: { className?: string }) {
  const unread = useUnreadCount();
  const count = unread.status === "success" ? unread.data : 0;
  // On Notifications itself the rows carry the clay unread dots: one clay use per view (BRAND §4).
  const here = usePathname() === "/notifications";
  return (
    <Link
      href="/notifications"
      aria-current={here ? "page" : undefined}
      aria-label={count > 0 ? `Notifications, ${count} unread` : "Notifications"}
      className={cn("relative inline-flex size-11 items-center justify-center rounded-full text-ink-2 transition-colors duration-fast hover:bg-olive-50 hover:text-olive-700 lg:size-10", className)}
    >
      <Bell className="size-[22px]" strokeWidth={1.5} />
      {count > 0 && !here && (
        <span aria-hidden className="absolute top-2.5 right-2.5 size-2">
          {/* One soft ring, once, when the dot appears: something just arrived. */}
          <span className="ping-once absolute inset-0 rounded-full bg-clay" />
          <span className="absolute inset-0 rounded-full bg-clay ring-2 ring-paper" />
        </span>
      )}
    </Link>
  );
}

/** Top of a tab screen: brand row + bell on mobile, then the page title (Fraunces). On desktop the sidebar's
 * Notifications item carries the unread dot, so clay appears once per view (BRAND §4). */
export function PageTop({
  title,
  subtitle,
  actions,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  const brandName = useBrandName();
  return (
    <header className={cn("mb-5 lg:mb-8", className)}>
      <div className="-mx-1 mb-4 flex items-center justify-between lg:hidden">
        <Link href="/" aria-label={`${brandName} home`} className="rounded-md px-1">
          <BrandWordmark size={28} />
        </Link>
        <BellButton />
      </div>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <TextReveal as="h1" className="text-3xl leading-[2.35rem] lg:text-4xl">
            {title}
          </TextReveal>
          {subtitle && (
            <TextReveal as="p" variant="block" delay={180} className="mt-1 text-base text-ink-2">
              {subtitle}
            </TextReveal>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {actions}
        </div>
      </div>
    </header>
  );
}

/** Header for inner screens. `back` = href, or true to go back in history. */
export function InnerHeader({
  title,
  back = true,
  action,
  sub,
  className,
}: {
  title: ReactNode;
  back?: string | boolean;
  action?: ReactNode;
  sub?: ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const backButton =
    typeof back === "string" ? (
      <Link href={back} aria-label="Back" className="inline-flex size-11 items-center justify-center rounded-full text-ink-2 transition-colors duration-fast hover:bg-olive-50 lg:size-10">
        <ArrowLeft className="size-[22px]" strokeWidth={1.5} />
      </Link>
    ) : back ? (
      <IconButton label="Back" onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}>
        <ArrowLeft className="size-[22px]" strokeWidth={1.5} />
      </IconButton>
    ) : (
      <span className="size-11 lg:size-10" />
    );
  return (
    <header className={cn("sticky top-0 z-sticky -mx-4 mb-4 border-b border-line bg-paper/95 px-2 backdrop-blur-sm lg:static lg:mx-0 lg:mb-6 lg:border-0 lg:bg-transparent lg:px-0 lg:backdrop-blur-none", className)}>
      <div className="flex h-14 items-center gap-1 lg:h-auto lg:gap-2">
        {backButton}
        <div className="min-w-0 flex-1 text-center lg:text-left">
          {/* Truncated lines reveal as a block (inline-block words would break the ellipsis). */}
          <TextReveal as="h1" variant="block" className="truncate font-sans text-[1.0625rem] font-semibold tracking-normal lg:font-display lg:text-3xl lg:font-[450] lg:tracking-[-0.02em]">
            {title}
          </TextReveal>
          {sub && (
            <TextReveal as="p" variant="block" delay={140} className="truncate text-xs text-ink-3 lg:text-sm">
              {sub}
            </TextReveal>
          )}
        </div>
        <div className="flex min-w-11 justify-end lg:min-w-0">{action}</div>
      </div>
    </header>
  );
}
