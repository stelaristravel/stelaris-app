"use client";
// PR · Profile — PROTOTYPE_SPEC §7-K. Header tile (avatar, name, email, plan stamp, stats Trips · Countries ·
// Activities), rows → /profile/:section, (Log out) with a confirm dialog → /welcome.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, HeartHandshake, KeyRound, LifeBuoy, LogOut, SlidersHorizontal, Star, UserRound } from "lucide-react";
import { Avatar } from "@/components/Brand";
import { Button } from "@/components/Button";
import { ErrorState, LoadingBlock, Skeleton } from "@/components/Feedback";
import { BentoTile, ListRow, RowList } from "@/components/Layout";
import { ConfirmDialog } from "@/components/Overlay";
import { Stamp } from "@/components/Stamp";
import { PageTop } from "@/components/shell/Headers";
import { authService } from "@/services/auth";
import { tripsService } from "@/services/trips";
import { usersService } from "@/services/users";
import { useAction, useQuery } from "@/services/useQuery";
import { useBrandName } from "@/store/brand";

const PLAN_LABEL = { free: "Free", member: "Member", premium: "Premium" } as const;

export const PROFILE_SECTIONS = [
  { id: "personal", title: "Personal information", sub: "Name, email, phone, home airport", icon: UserRound },
  { id: "companions", title: "Travel companions", sub: "The people you travel with", icon: HeartHandshake },
  { id: "billing", title: "Plan & billing", sub: "Your plan and invoices", icon: CreditCard },
  { id: "loyalty", title: "Loyalty programs", sub: "Airline and hotel numbers", icon: Star },
  { id: "preferences", title: "Preferences", sub: "Interests, pace, notifications, units", icon: SlidersHorizontal },
  { id: "security", title: "Security", sub: "Password and devices", icon: KeyRound },
  { id: "help", title: "Help & support", sub: "FAQ, contact, Terms, Privacy", icon: LifeBuoy },
] as const;

export function PRProfile() {
  const brandName = useBrandName();
  const router = useRouter();
  const me = useQuery("me", usersService.me);
  const trips = useQuery("trips", tripsService.list);
  const [confirm, setConfirm] = useState(false);
  const signOut = useAction(authService.signOut);

  const stats =
    trips.status === "success"
      ? [
          { label: "Trips", value: trips.data.filter((t) => t.status !== "draft").length },
          { label: "Countries", value: new Set(trips.data.filter((t) => t.status !== "draft").map((t) => t.destination.countryCode)).size },
          { label: "Activities", value: trips.data.reduce((n, t) => n + t.likedActivityIds.length, 0) },
        ]
      : null;

  const onLogOut = async () => {
    await signOut.run();
    setConfirm(false);
    router.push("/welcome");
  };

  return (
    <>
      <PageTop title="Profile" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
        <BentoTile wash="mist" className="lg:col-span-5 lg:self-start">
          {me.status === "loading" ? (
            <LoadingBlock label="Loading your profile">
              <Skeleton className="size-16 rounded-full" />
              <Skeleton className="mt-4 h-6 w-40" />
              <Skeleton className="mt-2 h-4 w-52" />
            </LoadingBlock>
          ) : me.status === "error" ? (
            <ErrorState body={me.error} onRetry={me.retry} />
          ) : (
            <>
              <div className="flex items-center gap-4">
                <Avatar name={`${me.data.firstName} ${me.data.lastName}`} size={64} />
                <div className="min-w-0">
                  <h2 className="truncate text-2xl">{me.data.firstName} {me.data.lastName}</h2>
                  <p className="truncate text-sm text-ink-2">{me.data.email}</p>
                  <Stamp className="mt-2">{PLAN_LABEL[me.data.plan]}</Stamp>
                </div>
              </div>
              <dl className="mt-6 grid grid-cols-3 divide-x divide-line rounded-md border border-line">
                {(stats ?? [{ label: "Trips", value: "–" }, { label: "Countries", value: "–" }, { label: "Activities", value: "–" }]).map((s) => (
                  <div key={s.label} className="px-3 py-3 text-center">
                    <dd className="font-display text-2xl tabular">{s.value}</dd>
                    <dt className="text-xs text-ink-3">{s.label}</dt>
                  </div>
                ))}
              </dl>
            </>
          )}
        </BentoTile>

        <div className="lg:col-span-7">
          <BentoTile className="py-2! lg:py-3!">
            <RowList>
              {PROFILE_SECTIONS.map((s) => (
                <ListRow key={s.id} href={`/profile/${s.id}`} icon={<s.icon strokeWidth={1.5} />} title={s.title} subtitle={s.sub} />
              ))}
            </RowList>
          </BentoTile>
          <Button variant="ghost-destructive" className="mt-4" icon={<LogOut aria-hidden className="size-[18px]" strokeWidth={1.5} />} onClick={() => setConfirm(true)}>
            Log out
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={onLogOut}
        loading={signOut.pending}
        title={`Log out of ${brandName}?`}
        body="Your trips and documents stay saved in your account."
        confirmLabel="Log out"
      />
    </>
  );
}
