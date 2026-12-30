"use client";
// N1 · Notifications — PROTOTYPE_SPEC §7-J. Tabs All · Trips · Alerts · Account; rows → their link;
// (Mark all as read). Empty: “You're all caught up.”
import { useId, useState } from "react";
import { CheckCheck } from "lucide-react";
import { toast } from "sonner";
import type { NotificationKind } from "@/lib/types";
import { Button } from "@/components/Button";
import { Tabs, tabPanelProps } from "@/components/Controls";
import { EmptyState, ErrorState, LoadingBlock, Skeleton } from "@/components/Feedback";
import { NotificationRow } from "@/components/NotificationRow";
import { PageTop } from "@/components/shell/Headers";
import { notificationsService } from "@/services/notifications";
import { useAction, useQuery } from "@/services/useQuery";
import { useReviewState } from "../_shared/hooks";

type Tab = "all" | "trips" | "alerts" | "account";
const GROUP: Record<NotificationKind, Exclude<Tab, "all">> = {
  checkin: "trips",
  trip_reminder: "trips",
  proposal: "trips",
  booking_confirmed: "trips",
  message: "trips",
  weather: "alerts",
  doc_expiry: "alerts",
  advisory: "alerts",
  account: "account",
};

export function N1Notifications() {
  const review = useReviewState();
  const [tab, setTab] = useState<Tab>("all");
  const tabsId = useId();
  const notes = useQuery("notifications", notificationsService.list);
  const markAll = useAction(notificationsService.markAllRead);

  const all = review === "empty" ? [] : notes.status === "success" ? notes.data : [];
  const list = tab === "all" ? all : all.filter((n) => GROUP[n.kind] === tab);
  const unread = all.filter((n) => !n.read).length;
  const now = new Date().toISOString();

  const onMarkAll = async () => {
    if (await markAll.run()) toast.success("All notifications marked as read.");
    else toast.error("We couldn't update your notifications. Try again.");
  };

  return (
    <>
      <PageTop
        title="Notifications"
        subtitle={notes.status === "success" && review !== "empty" ? (unread ? `${unread} unread` : "Nothing new") : undefined}
        actions={
          unread > 0 && (
            <Button variant="ghost" size="sm" onClick={onMarkAll} loading={markAll.pending} icon={<CheckCheck aria-hidden className="size-4" strokeWidth={1.75} />}>
              Mark all as read
            </Button>
          )
        }
      />
      <Tabs
        idBase={tabsId}
        label="Notification types"
        value={tab}
        onChange={setTab}
        className="mb-2"
        tabs={[
          { value: "all", label: "All" },
          { value: "trips", label: "Trips" },
          { value: "alerts", label: "Alerts" },
          { value: "account", label: "Account" },
        ]}
      />
      <div {...tabPanelProps(tabsId, tab)} className="max-w-3xl">
        {review === "loading" || notes.status === "loading" ? (
          <LoadingBlock label="Loading notifications">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex gap-3.5 py-3.5">
                <Skeleton className="size-9 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>
            ))}
          </LoadingBlock>
        ) : notes.status === "error" ? (
          <ErrorState body={notes.error} onRetry={notes.retry} />
        ) : list.length === 0 ? (
          <EmptyState title="You're all caught up." body={tab === "all" ? "We'll let you know about check-ins, weather and your documents." : "Nothing here right now."} illustration="bell" className="mt-6" />
        ) : (
          <ul className="stagger-in divide-y divide-line">
            {list.map((n) => (
              <li key={n.id}>
                <NotificationRow n={n} now={now} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
