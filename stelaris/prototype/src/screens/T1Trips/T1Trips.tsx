"use client";
// T1 · Trips — PROTOTYPE_SPEC §7-H. Trips the team plans show their conversation first, with a dot when it needs you. Tabs Upcoming · Planning · Past; cards → T2; [Plan a trip].
// Empty: Upcoming “No upcoming trips.” [Plan a trip] · Past “Your past trips will live here.”
import { useId } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { ButtonLink } from "@/components/Button";
import { Tabs, tabPanelProps } from "@/components/Controls";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/Feedback";
import { TripCard, TripCardSkeleton } from "@/components/TripCard";
import { PageTop } from "@/components/shell/Headers";
import { tripBucket, tripsService } from "@/services/trips";
import { useQuery } from "@/services/useQuery";
import { TeamChats } from "./TeamChats";
import { useReviewState, useToday } from "../_shared/hooks";

type Tab = "upcoming" | "planning" | "past";
const TABS: Tab[] = ["upcoming", "planning", "past"];

export function T1Trips() {
  const router = useRouter();
  const params = useSearchParams();
  const review = useReviewState();
  const today = useToday();
  const trips = useQuery("trips", tripsService.list);

  const fromUrl = (params.get("tab") ?? review) as Tab | null;
  const tab: Tab = fromUrl && TABS.includes(fromUrl) ? fromUrl : "upcoming";
  const tabsId = useId();
  const setTab = (t: Tab) => router.replace(`/trips?tab=${t}`, { scroll: false });

  const all = review === "empty" ? [] : trips.status === "success" ? trips.data : [];
  const byTab = (t: Tab) => all.filter((x) => tripBucket(x, today) === t);
  // Past trips read newest first; the others soonest first.
  const list = tab === "past" ? [...byTab("past")].reverse() : byTab(tab);

  return (
    <>
      <PageTop
        title="Trips"
        actions={
          <ButtonLink href="/trips/new/destination?new=1" size="sm" icon={<Plus aria-hidden className="size-4" strokeWidth={2} />} className="hidden sm:inline-flex">
            Plan a trip
          </ButtonLink>
        }
      />

      <TeamChats trips={all} />

      <Tabs
        idBase={tabsId}
        label="Trips"
        value={tab}
        onChange={setTab}
        className="mb-5"
        tabs={[
          { value: "upcoming", label: "Upcoming", count: trips.status === "success" ? byTab("upcoming").length : undefined },
          { value: "planning", label: "Planning", count: trips.status === "success" ? byTab("planning").length : undefined },
          { value: "past", label: "Past", count: trips.status === "success" ? byTab("past").length : undefined },
        ]}
      />

      <div {...tabPanelProps(tabsId, tab)}>
        {review === "loading" || trips.status === "loading" ? (
          <LoadingBlock label="Loading your trips">
            <div className="stagger-in grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
              {[0, 1, 2].map((i) => <TripCardSkeleton key={i} />)}
            </div>
          </LoadingBlock>
        ) : trips.status === "error" ? (
          <ErrorState body={trips.error} onRetry={trips.retry} />
        ) : list.length === 0 ? (
          <EmptyForTab tab={tab} />
        ) : (
          <ul className="stagger-in grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
            {list.map((t) => (
              <li key={t.id}>
                <TripCard trip={t} className="h-full" headingLevel={2} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <ButtonLink href="/trips/new/destination?new=1" block className="mt-6 sm:hidden" icon={<Plus aria-hidden className="size-4" strokeWidth={2} />}>
        Plan a trip
      </ButtonLink>
    </>
  );
}

function EmptyForTab({ tab }: { tab: Tab }) {
  if (tab === "past") return <EmptyState title="Your past trips will live here." body="After a trip ends you'll find its itinerary and documents here." illustration="map" />;
  if (tab === "planning")
    return (
      <EmptyState
        title="Nothing in planning."
        body="Drafts and trips our team is planning for you show up here."
        illustration="compass"
        action={<ButtonLink href="/trips/new/destination?new=1" variant="secondary">Plan a trip</ButtonLink>}
      />
    );
  return <EmptyState title="No upcoming trips." body="Plan one and it will show up here." illustration="suitcase" action={<ButtonLink href="/trips/new/destination?new=1">Plan a trip</ButtonLink>} />;
}
