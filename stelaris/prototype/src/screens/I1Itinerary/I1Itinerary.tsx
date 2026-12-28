"use client";
// I1 · Itinerary — PROTOTYPE_SPEC §7-D. Header: destination + dates · Itinerary | Map.
// List: collapsible days, items with time, icon, title, area and the travel time on the dashed route line.
// Map: stylized map, “Total trip” (everything still to do) or one day: numbered pins, day chips, route line. Item → sheet: [Move to another day] ·
// [Change time] · (Remove → toast with Undo). (+ Add activity) → skipped activities · (Re-run, confirm) ·
// [Next: hotels] for drafts.
import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { CalendarClock, CalendarRange, ChevronDown, Clock, Plus, RefreshCw, Trash2 } from "lucide-react";
import type { Activity, ItineraryDay, ItineraryItem } from "@/lib/types";
import { cn } from "@/lib/cn";
import { formatRange, formatTime, formatWeekday, hhmmOf, minutesOf, pluralize } from "@/lib/format";
import { remainingStops } from "@/lib/feedback";
import { relinkDays } from "@/lib/itinerary";
import { interestLabel, PACES } from "@/lib/labels";
import { Button, ButtonLink } from "@/components/Button";
import { SegmentedControl } from "@/components/Controls";
import { Label } from "@/components/Field";
import { EmptyState, ErrorState, LoadingBlock, Skeleton } from "@/components/Feedback";
import { BentoTile, RouteLine } from "@/components/Layout";
import { ConfirmDialog, Sheet } from "@/components/Overlay";
import { Stamp } from "@/components/Stamp";
import { StylizedMap } from "@/components/StylizedMap";
import { InnerHeader } from "@/components/shell/Headers";
import { catalogService } from "@/services/catalog";
import { tripsService, type TripWithDestination } from "@/services/trips";
import { useQuery } from "@/services/useQuery";
import { ItemIcon, ItemSheet } from "../_shared/ItineraryParts";
import { useNowTime, useReviewState, useRouteId, useToday } from "../_shared/hooks";

type View = "list" | "map";
const EDITABLE = new Set(["activity", "meal", "free"]);
/** “Change time”: 30-minute steps from 07:00 to 22:30 (Phase 2 brief). */
const TIMES = Array.from({ length: 32 }, (_, i) => hhmmOf(7 * 60 + i * 30));

export function I1Itinerary() {
  const id = useRouteId();
  const review = useReviewState();
  const trip = useQuery(`trip:${id}`, () => tripsService.get(id));
  const acts = useQuery(`activities:${trip.status === "success" ? trip.data.destinationId : "waiting"}`, () =>
    trip.status === "success" ? catalogService.activities(trip.data.destinationId) : new Promise<never>(() => {}),
  );
  const t = trip.status === "success" ? trip.data : null;
  const loading = review === "loading" || trip.status === "loading" || (trip.status === "success" && acts.status === "loading");
  const error = review === "error" ? "We couldn't load your itinerary." : trip.status === "error" ? trip.error : acts.status === "error" ? acts.error : null;

  return (
    <>
      <InnerHeader title={t ? t.destination.city : "Itinerary"} sub={t ? formatRange(t.startDate, t.endDate) : undefined} back={`/trips/${id}`} />
      {error ? (
        <ErrorState body={error} onRetry={() => (trip.status === "error" ? trip.retry() : acts.status === "error" ? acts.retry() : location.reload())} />
      ) : loading || !t || acts.status !== "success" ? (
        <ItinerarySkeleton />
      ) : (
        <Planner key={`${t.id}:${t.itineraryBuild ?? 0}`} trip={t} activities={acts.data} />
      )}
    </>
  );
}

function Planner({ trip, activities }: { trip: TripWithDestination; activities: Activity[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const review = useReviewState();
  const view: View = (params.get("view") ?? review) === "map" ? "map" : "list";
  const setView = (v: View) => router.replace(`/trips/${trip.id}/itinerary${v === "map" ? "?view=map" : ""}`, { scroll: false });

  // Local copy so edits are instant; every change is saved (local-first). A rebuilt itinerary remounts this (key).
  const [days, setDays] = useState<ItineraryDay[]>(trip.itinerary);
  const [open, setOpen] = useState<{ item: ItineraryItem; dayIndex: number } | null>(null);
  const [adding, setAdding] = useState(false);
  const [rerun, setRerun] = useState(false);
  const byId = useMemo(() => new Map(activities.map((a) => [a.id, a])), [activities]);

  const commit = (next: ItineraryDay[]) => {
    const linked = relinkDays(next, activities);
    setDays(linked);
    tripsService.setItinerary(trip.id, linked).catch(() => toast.error("We couldn't save that change. Try again."));
  };

  const removeItem = (dayIndex: number, item: ItineraryItem) => {
    const before = days;
    commit(days.map((d, i) => (i === dayIndex ? { ...d, items: d.items.filter((x) => x.id !== item.id) } : d)));
    setOpen(null);
    toast.success(`Removed ${item.title}.`, { action: { label: "Undo", onClick: () => commit(before) } });
  };
  const moveItem = (from: number, to: number, item: ItineraryItem) => {
    commit(days.map((d, i) => (i === from ? { ...d, items: d.items.filter((x) => x.id !== item.id) } : i === to ? { ...d, items: [...d.items, item] } : d)));
    setOpen(null);
    toast.success(`Moved to Day ${to + 1}.`);
  };
  const retime = (dayIndex: number, item: ItineraryItem, time: string) => {
    commit(days.map((d, i) => (i === dayIndex ? { ...d, items: d.items.map((x) => (x.id === item.id ? { ...x, time } : x)) } : d)));
    setOpen(null);
    toast.success(`Moved to ${formatTime(time)}.`);
  };

  if (days.length === 0)
    return (
      <EmptyState
        title="No itinerary yet."
        body="Swipe what you'd enjoy and we'll organize it by day."
        illustration="map"
        action={<ButtonLink href={`/trips/${trip.id}/swipe`}>Swipe activities</ButtonLink>}
      />
    );

  const placed = new Set(days.flatMap((d) => d.items.map((x) => x.activityId).filter(Boolean)));
  const activityCount = placed.size;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          label="View"
          value={view}
          onChange={setView}
          options={[
            { value: "list", label: "Itinerary" },
            { value: "map", label: "Map" },
          ]}
          className="w-full sm:w-64"
        />
        <div className="flex w-full gap-2 sm:w-auto">
          <Button variant="secondary" size="sm" className="flex-1 sm:flex-none" icon={<Plus aria-hidden className="size-4" strokeWidth={1.75} />} onClick={() => setAdding(true)}>
            Add activity
          </Button>
          <Button variant="ghost" size="sm" className="flex-1 sm:flex-none" icon={<RefreshCw aria-hidden className="size-4" strokeWidth={1.75} />} onClick={() => setRerun(true)}>
            Re-run
          </Button>
        </div>
      </div>

      <p className="mb-4 text-sm text-ink-3">
        {pluralize(days.length, "day")} · {pluralize(activityCount, "activity", "activities")} · {PACES.find((p) => p.value === trip.preferences.pace)?.label} pace
      </p>

      {/* List ↔ map swaps in place: re-mounted by key so the short swap-in plays (APP_HANDOFF §5.5). */}
      <div key={view} className="swap-in">
        {view === "list" ? (
          <ListView days={days} onOpen={(item, dayIndex) => setOpen({ item, dayIndex })} onAdd={() => setAdding(true)} />
        ) : (
          <MapView days={days} byId={byId} city={trip.destination.city} onOpen={(item, dayIndex) => setOpen({ item, dayIndex })} />
        )}
      </div>

      {trip.status === "draft" && (
        <BentoTile tone="sunken" wash="sand" className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-xl">Looks good?</p>
            <p className="text-sm text-ink-2">Next, find a place to stay and how to get there.</p>
          </div>
          <ButtonLink href={`/trips/${trip.id}/hotels`} className="w-full sm:w-auto">Next: hotels</ButtonLink>
        </BentoTile>
      )}

      <EditItemSheet
        key={open?.item.id ?? "none"}
        trip={trip}
        open={open}
        days={days}
        activity={open?.item.activityId ? byId.get(open.item.activityId) : undefined}
        onClose={() => setOpen(null)}
        onRemove={removeItem}
        onMove={moveItem}
        onRetime={retime}
      />
      <AddActivitySheet
        open={adding}
        onClose={() => setAdding(false)}
        trip={trip}
        activities={activities}
        placed={placed}
        days={days}
        onAdd={(a, dayIndex, time) => {
          commit(days.map((d, i) => (i === dayIndex ? { ...d, items: [...d.items, { id: `${trip.id}-add-${a.id}`, time, kind: "activity", title: a.title, area: a.area, activityId: a.id }] } : d)));
          tripsService.swipe(trip.id, a.id, true).catch(() => {});
          toast.success(`${a.title} added to Day ${dayIndex + 1}.`);
        }}
      />
      <ConfirmDialog
        open={rerun}
        onClose={() => setRerun(false)}
        onConfirm={() => {
          setRerun(false);
          router.push(`/trips/${trip.id}/running`);
        }}
        title="Re-run your itinerary?"
        body="We'll organize your kept activities again. Changes you made to days and times will be replaced."
        confirmLabel="Re-run"
      />
    </>
  );
}

// ---- List view ----

function ListView({ days, onOpen, onAdd }: { days: ItineraryDay[]; onOpen: (item: ItineraryItem, dayIndex: number) => void; onAdd: () => void }) {
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const toggle = (i: number) => setCollapsed((c) => (c.has(i) ? new Set([...c].filter((x) => x !== i)) : new Set([...c, i])));

  return (
    <div className="space-y-3">
      {days.map((day, i) => {
        const isOpen = !collapsed.has(i);
        const count = day.items.filter((x) => x.kind === "activity").length;
        return (
          <section key={day.date} id={`day-${i + 1}`} className="tile-wash tile-wash-auto scroll-mt-20 rounded-lg border border-line bg-surface shadow-card">
            <h2 className="font-sans text-base tracking-normal">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`day-${i + 1}-items`}
                onClick={() => toggle(i)}
                className="flex min-h-14 w-full items-center gap-3 px-4 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="font-display text-xl text-ink">Day {i + 1}</span>
                  <span className="text-ink-2"> · {formatWeekday(day.date)}</span>
                </span>
                {count > 0 && <span className="text-sm text-ink-3">{pluralize(count, "activity", "activities")}</span>}
                <ChevronDown aria-hidden className={cn("size-5 text-ink-3 transition-transform duration-base ease-soft", isOpen && "rotate-180")} strokeWidth={1.5} />
              </button>
            </h2>
            {isOpen && (
              <div id={`day-${i + 1}-items`} className="border-t border-line px-2 py-3 lg:px-3">
                {day.items.length === 0 ? (
                  <div className="flex flex-col items-start gap-2 px-2 py-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-base text-ink-2">Nothing planned. A free day.</p>
                    <Button variant="ghost" size="sm" onClick={onAdd} icon={<Plus aria-hidden className="size-4" strokeWidth={1.75} />}>
                      Add activity
                    </Button>
                  </div>
                ) : (
                  <ol>
                    {day.items.map((item, j) => (
                      <li key={item.id}>
                        {item.travelFromPrev && (
                          <p className="flex items-center gap-1.5 py-1 pl-[5.25rem] text-xs text-ink-3">
                            <Clock aria-hidden className="size-3.5" strokeWidth={1.5} />
                            {item.travelFromPrev}
                          </p>
                        )}
                        <div className="flex gap-3">
                          <span className="w-[4.5rem] shrink-0 pt-2.5 text-right text-sm text-ink-2 tabular">{formatTime(item.time)}</span>
                          <span className="flex flex-col items-center">
                            <ItemIcon kind={item.kind} />
                            {j < day.items.length - 1 && <RouteLine direction="y" className="my-1 min-h-4 flex-1" />}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpen(item, i)}
                            className="mb-2 min-w-0 flex-1 rounded-md px-2 py-1.5 text-left transition-colors duration-fast hover:bg-sunken/60"
                          >
                            <span className="block text-base font-medium text-ink">{item.title}</span>
                            <span className="block text-sm text-ink-3">
                              {item.code && <span className="mr-2 font-mono text-ink-2">{item.code}</span>}
                              {item.area}
                            </span>
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

// ---- Map view ----

function MapView({ days, byId, city, onOpen }: { days: ItineraryDay[]; byId: Map<string, Activity>; city: string; onOpen: (item: ItineraryItem, dayIndex: number) => void }) {
  const today = useToday();
  const nowTime = useNowTime();
  const firstWithActs = Math.max(0, days.findIndex((d) => d.items.some((x) => x.activityId)));
  const [view, setView] = useState<number | "all">(firstWithActs);
  const all = view === "all";
  const everything = days.flatMap((d) => d.items).filter((x) => x.activityId && byId.has(x.activityId)).length;
  const stops = all
    ? remainingStops(days, byId, today, nowTime)
    : days[view].items.filter((x) => x.activityId && byId.has(x.activityId)).map((item) => ({ item, dayIndex: view }));
  // Numbers run across the whole list, so a pin and its row always match.
  const groups = days.map((_, i) => stops.map((s, n) => ({ ...s, n: n + 1 })).filter((s) => s.dayIndex === i));
  const done = everything - stops.length;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
      <div className="min-w-0 lg:col-span-7">
        <div className="scrollbar-none -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0" role="group" aria-label="Show on the map">
          {(["all", ...days.map((_, i) => i)] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={v === view}
              onClick={() => setView(v)}
              className={cn("stamp h-9 shrink-0 px-3 transition-colors duration-fast", v === view ? "border-olive-600 bg-olive-600 text-white" : "text-ink-2 hover:border-line-strong")}
            >
              {v === "all" ? "Total trip" : `Day ${v + 1}`}
            </button>
          ))}
        </div>
        <StylizedMap
          key={view}
          draw
          loop={false}
          drawDuration={0.7}
          // Several days don't make one route: the line is only drawn inside a day.
          route={!all}
          pins={stops.map(({ item }) => {
            const a = byId.get(item.activityId!)!;
            return { x: a.coords[0], y: a.coords[1] };
          })}
          label={`Map of ${city}, ${all ? "total trip" : `day ${view + 1}`}: ${stops.map((s) => s.item.title).join(", ") || "no activities"}`}
        />
      </div>
      <div className="min-w-0 lg:col-span-5">
        <h2 className="mb-2 font-sans text-sm font-semibold tracking-normal text-ink-2">
          {all ? `Total trip · ${pluralize(stops.length, "activity", "activities")} to do` : `Day ${view + 1} · ${formatWeekday(days[view].date)}`}
        </h2>
        {all && done > 0 && stops.length > 0 && <p className="-mt-1 mb-2 text-sm text-ink-3">{pluralize(done, "activity", "activities")} already done, not shown.</p>}
        {stops.length === 0 ? (
          <p className="rounded-md bg-sunken px-4 py-3 text-base text-ink-2">
            {!all ? "No activities this day." : everything > 0 ? "Nothing left to do. You've been through every activity." : "No activities in this trip yet."}
          </p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
            {groups.map(
              (group, i) =>
                group.length > 0 && (
                  <div key={days[i].date} className="border-line not-first:border-t">
                    {all && (
                      <h3 className="bg-sunken/60 px-4 py-2 font-sans text-sm font-medium tracking-normal text-ink-2">
                        Day {i + 1} · {formatWeekday(days[i].date)}
                      </h3>
                    )}
                    <ol className="divide-y divide-line">
                      {group.map(({ item, n }) => (
                        <li key={item.id}>
                          <button type="button" onClick={() => onOpen(item, i)} className="flex min-h-16 w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-sunken/60">
                            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-olive-600 text-xs font-semibold text-white tabular">{n}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-base font-medium text-ink">{item.title}</span>
                              <span className="block text-sm text-ink-3 tabular">
                                {formatTime(item.time)} · {item.area}
                                {item.travelFromPrev && ` · ${item.travelFromPrev}`}
                              </span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ol>
                  </div>
                ),
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ---- Item sheet: details, move, change time, remove ----

function EditItemSheet({
  trip,
  open,
  days,
  activity,
  onClose,
  onRemove,
  onMove,
  onRetime,
}: {
  trip: TripWithDestination;
  open: { item: ItineraryItem; dayIndex: number } | null;
  days: ItineraryDay[];
  activity?: Activity;
  onClose: () => void;
  onRemove: (dayIndex: number, item: ItineraryItem) => void;
  onMove: (from: number, to: number, item: ItineraryItem) => void;
  onRetime: (dayIndex: number, item: ItineraryItem, time: string) => void;
}) {
  const [mode, setMode] = useState<"detail" | "move" | "time">("detail");
  const [time, setTime] = useState(open?.item.time ?? "09:00");
  const editable = !!open && EDITABLE.has(open.item.kind);
  const day = open ? days[open.dayIndex] : undefined;

  const actions =
    open && editable ? (
      mode === "detail" ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button variant="secondary" className="sm:flex-1" icon={<CalendarRange aria-hidden className="size-[18px]" strokeWidth={1.5} />} onClick={() => setMode("move")} disabled={days.length < 2}>
            Move to another day
          </Button>
          <Button variant="secondary" className="sm:flex-1" icon={<CalendarClock aria-hidden className="size-[18px]" strokeWidth={1.5} />} onClick={() => setMode("time")}>
            Change time
          </Button>
          <Button variant="ghost-destructive" icon={<Trash2 aria-hidden className="size-[18px]" strokeWidth={1.5} />} onClick={() => onRemove(open.dayIndex, open.item)}>
            Remove
          </Button>
        </div>
      ) : mode === "time" ? (
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => setMode("detail")}>Back</Button>
          <Button className="flex-1" onClick={() => onRetime(open.dayIndex, open.item, time)} disabled={time === open.item.time}>
            Save time
          </Button>
        </div>
      ) : (
        <Button variant="ghost" onClick={() => setMode("detail")}>Back</Button>
      )
    ) : undefined;

  return (
    <ItemSheet trip={mode === "detail" ? trip : undefined} item={open?.item ?? null} day={day} activity={mode === "detail" ? activity : undefined} onClose={onClose} actions={actions}>
      {open && mode === "move" && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink-2">Move to</legend>
          <ul className="divide-y divide-line rounded-md border border-line">
            {days.map((d, i) => (
              <li key={d.date}>
                <button
                  type="button"
                  disabled={i === open.dayIndex}
                  onClick={() => onMove(open.dayIndex, i, open.item)}
                  className="flex min-h-12 w-full items-center justify-between gap-3 px-4 text-left hover:bg-sunken/60 disabled:opacity-50"
                >
                  <span>
                    <span className="font-medium text-ink">Day {i + 1}</span>
                    <span className="text-ink-2"> · {formatWeekday(d.date)}</span>
                  </span>
                  {i === open.dayIndex ? <span className="text-sm text-ink-3">Current</span> : <span className="text-sm text-ink-3">{pluralize(d.items.filter((x) => x.kind === "activity").length, "activity", "activities")}</span>}
                </button>
              </li>
            ))}
          </ul>
        </fieldset>
      )}
      {open && mode === "time" && (
        <div>
          <Label htmlFor="item-time">New time</Label>
          <select
            id="item-time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="h-11 w-full rounded-sm border border-line-strong bg-surface px-3 text-base text-ink outline-none focus:border-olive-500 focus:ring-[3px] focus:ring-olive-200"
          >
            {(TIMES.includes(open.item.time) ? TIMES : [...TIMES, open.item.time].sort()).map((t) => (
              <option key={t} value={t}>{formatTime(t)}</option>
            ))}
          </select>
          {activity?.opens && activity.closes && (minutesOf(time) < minutesOf(activity.opens) || minutesOf(time) + activity.durationMin > minutesOf(activity.closes)) && (
            <p className="mt-2 text-sm text-warning" role="status">
              It&rsquo;s open {formatTime(activity.opens)} – {formatTime(activity.closes)}. You might arrive when it&rsquo;s closed.
            </p>
          )}
        </div>
      )}
      {open && !editable && mode === "detail" && <Stamp tone="ink">Fixed time</Stamp>}
    </ItemSheet>
  );
}

// ---- Add activity: the ones you skipped (and kept ones that didn't fit) ----

/** First open slot on that day that fits the activity's hours. */
function suggestTime(day: ItineraryDay, a: Activity): string {
  const taken = new Set(day.items.map((x) => x.time));
  const opens = minutesOf(a.opens ?? "00:00");
  const closes = minutesOf(a.closes ?? "23:59");
  const fit = ["09:30", "11:30", "14:30", "16:00", "18:30"].find((t) => !taken.has(t) && minutesOf(t) >= opens && minutesOf(t) + a.durationMin <= closes);
  return fit ?? hhmmOf(Math.max(opens, 9 * 60));
}

function AddActivitySheet({
  open,
  onClose,
  trip,
  activities,
  placed,
  days,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  trip: TripWithDestination;
  activities: Activity[];
  placed: Set<string | undefined>;
  days: ItineraryDay[];
  onAdd: (a: Activity, dayIndex: number, time: string) => void;
}) {
  const [dayIndex, setDayIndex] = useState(0);
  const left = activities.filter((a) => !placed.has(a.id));
  const skipped = left.filter((a) => trip.skippedActivityIds.includes(a.id));
  const rest = left.filter((a) => !trip.skippedActivityIds.includes(a.id));
  const list = [...skipped, ...rest];

  return (
    <Sheet open={open} onClose={onClose} title="Add activity" description={list.length ? "From the ones you skipped or haven't placed yet." : undefined}>
      {list.length === 0 ? (
        <EmptyState compact illustration="compass" title="No activities left." body={`Every activity we have for ${trip.destination.city} is already in your days.`} />
      ) : (
        <>
          <Label htmlFor="add-day">Add to</Label>
          <select
            id="add-day"
            value={dayIndex}
            onChange={(e) => setDayIndex(Number(e.target.value))}
            className="mb-4 h-11 w-full rounded-sm border border-line-strong bg-surface px-3 text-base text-ink outline-none focus:border-olive-500 focus:ring-[3px] focus:ring-olive-200"
          >
            {days.map((d, i) => (
              <option key={d.date} value={i}>
                Day {i + 1} · {formatWeekday(d.date)}
              </option>
            ))}
          </select>
          <ul className="divide-y divide-line">
            {list.map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-medium text-ink">{a.title}</span>
                  <span className="block text-sm text-ink-3">
                    {a.area} · {interestLabel(a.category)}
                    {trip.skippedActivityIds.includes(a.id) && " · Skipped"}
                  </span>
                </span>
                <Button size="sm" variant="secondary" onClick={() => onAdd(a, dayIndex, suggestTime(days[dayIndex], a))} aria-label={`Add ${a.title} to day ${dayIndex + 1}`}>
                  Add
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Sheet>
  );
}

function ItinerarySkeleton() {
  return (
    <LoadingBlock label="Loading your itinerary">
      <Skeleton className="mb-5 h-11 w-full sm:w-64" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="mb-3 rounded-lg border border-line bg-surface p-4 shadow-card">
          <Skeleton className="h-6 w-40" />
          <div className="mt-4 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-5/6" />
          </div>
        </div>
      ))}
    </LoadingBlock>
  );
}
