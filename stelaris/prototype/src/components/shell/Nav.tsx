"use client";
// App navigation (PROTOTYPE_SPEC §3): mobile bottom nav with a raised olive "+" and,
// from 1024px, a left sidebar. Explore, Bookings, Support and Settings are folded in (confirm with Paz).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, House, Luggage, Plus, UserRound, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { useSlide } from "@/lib/motion";
import type { NavKey } from "@/screens/registry";
import type { Plan } from "@/lib/types";
import { Avatar, BrandWordmark } from "../Brand";
import { ButtonLink } from "../Button";
import { Stamp } from "../Stamp";
import { useBrandName } from "@/store/brand";

const PLAN_LABEL: Record<Plan, string> = { free: "Free", member: "Member", premium: "Premium" };

type Item = { key: NavKey; href: string; label: string; icon: ReactNode };

const ICON = "size-[22px]";
const ITEMS: Record<"home" | "trips" | "wallet" | "notifications" | "profile", Item> = {
  home: { key: "home", href: "/", label: "Home", icon: <House className={ICON} strokeWidth={1.5} /> },
  trips: { key: "trips", href: "/trips", label: "Trips", icon: <Luggage className={ICON} strokeWidth={1.5} /> },
  wallet: { key: "wallet", href: "/wallet", label: "Wallet", icon: <Wallet className={ICON} strokeWidth={1.5} /> },
  notifications: { key: "notifications", href: "/notifications", label: "Notifications", icon: <Bell className={ICON} strokeWidth={1.5} /> },
  profile: { key: "profile", href: "/profile", label: "Profile", icon: <UserRound className={ICON} strokeWidth={1.5} /> },
};

/** Unread dot on a nav icon; the count or the words next to it carry the meaning for screen readers. */
const NavDot = () => <span aria-hidden className="absolute -top-0.5 -right-1 size-2.5 rounded-full bg-clay ring-2 ring-surface" />;

/** `tripsNeedYou`: a proposal to answer or an unread message from the team. On Trips itself the list shows which. */
export function BottomNav({ active, tripsNeedYou = false }: { active?: NavKey; tripsNeedYou?: boolean }) {
  const left = [ITEMS.home, ITEMS.trips];
  const right = [ITEMS.wallet, ITEMS.profile];
  const slide = useSlide();
  const tab = (item: Item) => {
    const on = item.key === active;
    return (
      <Link
        key={item.key}
        href={item.href}
        aria-current={on ? "page" : undefined}
        className={cn(
          "flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium transition-colors duration-fast",
          on ? "text-olive-700" : "text-ink-3 hover:text-ink-2",
        )}
      >
        <span className="relative flex h-7 w-12 items-center justify-center">
          {on && <motion.span aria-hidden layoutId="bottom-nav-pill" transition={slide} className="absolute inset-0 rounded-full bg-olive-100" />}
          <span className="relative">
            {item.icon}
            {item.key === "trips" && tripsNeedYou && active !== "trips" && <NavDot />}
          </span>
        </span>
        <span className="max-w-full truncate px-0.5">
          {item.label}
          {item.key === "trips" && tripsNeedYou && <span className="sr-only">, something needs you</span>}
        </span>
      </Link>
    );
  };
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-nav border-t border-line bg-surface/95 pb-safe backdrop-blur-sm lg:hidden">
      <div className="mx-auto flex max-w-lg items-stretch px-2">
        {left.map(tab)}
        <div className="flex flex-1 items-start justify-center">
          <Link
            href="/trips/new/destination"
            aria-label="Plan a trip"
            aria-current={active === "plan" ? "page" : undefined}
            className="-mt-5 flex size-14 items-center justify-center rounded-full bg-olive-600 text-white shadow-lift ring-4 ring-paper transition-[background-color,scale] duration-fast ease-soft hover:bg-olive-700 active:scale-[.98]"
          >
            <Plus className="size-6" strokeWidth={1.75} />
          </Link>
        </div>
        {right.map(tab)}
      </div>
    </nav>
  );
}

export function Sidebar({
  active,
  tripsNeedYou = false,
  unread,
  user,
}: {
  active?: NavKey;
  tripsNeedYou?: boolean;
  unread: number;
  user?: { name: string; plan: Plan } | null;
}) {
  const brandName = useBrandName();
  const items = [ITEMS.home, ITEMS.trips, ITEMS.wallet, ITEMS.notifications, ITEMS.profile];
  const pathname = usePathname();
  // Clay once per view (BRAND §4): Notifications already shows clay unread dots, Swipe has the clay Keep button.
  const quietDot = active === "notifications" || pathname.endsWith("/swipe");
  const slide = useSlide();
  return (
    <aside aria-label="Sidebar" className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line px-4 py-6 lg:flex">
      <Link href="/" className="mb-8 flex items-center rounded-md px-2 py-1" aria-label={`${brandName} home`}>
        <BrandWordmark />
      </Link>
      <nav aria-label="Main" className="flex flex-col gap-1">
        {items.map((item) => {
          const on = item.key === active;
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={on ? "page" : undefined}
              className={cn(
                "relative flex h-11 items-center gap-3 rounded-md px-3 text-[0.9375rem] font-medium transition-colors duration-fast",
                on ? "text-olive-800" : "text-ink-2 hover:bg-sunken hover:text-ink",
              )}
            >
              {/* The highlight glides to the new section instead of jumping. */}
              {on && <motion.span aria-hidden layoutId="sidebar-active" transition={slide} className="absolute inset-0 rounded-md bg-olive-100" />}
              <span className="relative">
                {item.icon}
                {/* One dot at a time: what needs the member goes first; Notifications keeps its count. */}
                {item.key === "trips" && tripsNeedYou && active !== "trips" && !quietDot && <NavDot />}
                {item.key === "notifications" && unread > 0 && !quietDot && !tripsNeedYou && (
                  <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-clay ring-2 ring-paper" />
                )}
              </span>
              <span className="relative flex-1">
                {item.label}
                {item.key === "trips" && tripsNeedYou && <span className="sr-only">, something needs you</span>}
              </span>
              {item.key === "notifications" && unread > 0 && (
                <span className="relative text-xs text-ink-3 tabular">
                  {unread}
                  <span className="sr-only"> unread</span>
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <ButtonLink href="/trips/new/destination" className="mt-6" block icon={<Plus className="size-[18px]" strokeWidth={1.75} />}>
        Plan a trip
      </ButtonLink>
      {user && (
        <Link href="/profile" className="mt-auto flex items-center gap-3 rounded-md border border-line bg-surface p-3 shadow-card transition-[border-color,box-shadow] duration-fast hover:border-line-strong hover:shadow-card-hover">
          <Avatar name={user.name} size={36} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-ink">{user.name}</span>
            <Stamp tone={user.plan === "free" ? "ink" : "olive"} className="mt-1">{PLAN_LABEL[user.plan]}</Stamp>
          </span>
        </Link>
      )}
    </aside>
  );
}
