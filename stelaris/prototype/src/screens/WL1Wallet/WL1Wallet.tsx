"use client";
// WL1 · Wallet — PROTOTYPE_SPEC §7-I. Search, tabs Documents · Bookings · IDs · Loyalty, rows → WL4,
// One folder per person (lib/people). [Add document] → WL2, expiring-soon stamps, S8 passport banner, empty state.
import Link from "next/link";
import { useDeferredValue, useId, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Camera, FileUp, PenLine, Plus, Search } from "lucide-react";
import type { WalletDoc, WalletDocType } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { ME, docNameFor, foldersOf, personKey, personName, type Folder } from "@/lib/people";
import { Avatar } from "@/components/Brand";
import { Button, ButtonLink } from "@/components/Button";
import { Tabs, tabPanelProps } from "@/components/Controls";
import { Banner, EmptyState, ErrorState, LoadingBlock, Skeleton } from "@/components/Feedback";
import { Input } from "@/components/Field";
import { BentoTile, RowList, TileHeader } from "@/components/Layout";
import { PageTop } from "@/components/shell/Headers";
import { tripsService } from "@/services/trips";
import { walletService } from "@/services/wallet";
import { useQuery } from "@/services/useQuery";
import { useReviewState, useToday } from "../_shared/hooks";
import { usePeople } from "../_shared/people";
import { DOC_TYPES, DocRow, expiryState, problemSentence, tripDocProblems } from "../_shared/WalletParts";

type Tab = "documents" | "bookings" | "ids" | "loyalty";
const TABS: Tab[] = ["documents", "bookings", "ids", "loyalty"];

// Brief [A]: Documents = everything; the other tabs are filters.
const IN_TAB: Record<Tab, (t: WalletDocType) => boolean> = {
  documents: () => true,
  bookings: (t) => t === "booking" || t === "boarding_pass",
  ids: (t) => t === "passport" || t === "visa" || t === "id",
  loyalty: (t) => t === "loyalty",
};
const TAB_EMPTY: Record<Tab, string> = {
  documents: "No documents yet.",
  bookings: "No bookings yet.",
  ids: "No IDs yet.",
  loyalty: "No loyalty cards yet.",
};
const ORDER = DOC_TYPES.map((d) => d.value);

export function WL1Wallet() {
  const router = useRouter();
  const params = useSearchParams();
  const review = useReviewState();
  const today = useToday();
  const docs = useQuery("wallet", walletService.list);
  const trips = useQuery("trips", tripsService.list);
  const people = usePeople();
  const [q, setQ] = useState("");
  const query = useDeferredValue(q.trim().toLowerCase());

  const tabParam = params.get("tab") as Tab | null;
  const tab: Tab = tabParam && TABS.includes(tabParam) ? tabParam : "documents";
  const tabsId = useId();
  const setTab = (t: Tab) => router.replace(t === "documents" ? "/wallet" : `/wallet?tab=${t}`, { scroll: false });

  const loading = review === "loading" || docs.status === "loading" || trips.status === "loading";
  const raw: WalletDoc[] = review === "empty" || docs.status !== "success" ? [] : docs.data;
  // Review state “expiry-warning” shows the S8 case on any seed: the passport reads as expiring Oct 2027.
  const all = review === "expiry-warning" ? raw.map((d) => (d.type === "passport" ? { ...d, expiresAt: "2027-10-15" } : d)) : raw;
  const tripList = trips.status === "success" ? trips.data : [];
  const tripName = (id?: string) => (id ? tripList.find((t) => t.id === id)?.destination.city : undefined);

  // S8 and the visa case: every travel document checked against every upcoming trip's dates.
  const problems = tripDocProblems(all, tripList, today, people);
  const warnIds = new Set(problems.map((p) => p.doc.id));

  const matches = (d: WalletDoc) =>
    !query ||
    [d.title, d.holder, personName(personKey(d, people), people), d.number, d.numberFull, d.issuedBy, tripName(d.tripId)].some((v) => v?.toLowerCase().includes(query));
  const sorted = [...all].sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type) || a.title.localeCompare(b.title));
  const count = (t: Tab) => all.filter((d) => IN_TAB[t](d.type) && matches(d)).length;
  const list = sorted.filter((d) => IN_TAB[tab](d.type) && matches(d));
  // In Documents every companion has a folder, also an empty one: that's where their first document goes.
  const folders = foldersOf(list, people).filter((f) => f.docs.length > 0 || (tab === "documents" && !query));
  const soon = sorted.filter((d) => !warnIds.has(d.id) && (expiryState(d, today) === "soon" || expiryState(d, today) === "expired"));

  const addButton = (
    <ButtonLink href="/wallet/add" size="sm" icon={<Plus aria-hidden className="size-4" strokeWidth={2} />}>
      Add document
    </ButtonLink>
  );

  return (
    <>
      <PageTop title="Wallet" actions={all.length > 0 || loading ? addButton : undefined} />

      {docs.status === "error" ? (
        <BentoTile>
          <ErrorState body={docs.error} onRetry={docs.retry} />
        </BentoTile>
      ) : loading ? (
        <WalletSkeleton />
      ) : all.length === 0 ? (
        <BentoTile className="py-6">
          <EmptyState
            title="Keep your passport, visas and bookings here."
            body="Scan one, upload it or type in the details."
            illustration="passport"
            action={
              <ButtonLink href="/wallet/add?method=scan" icon={<Camera aria-hidden className="size-[18px]" strokeWidth={1.75} />}>
                Scan a document
              </ButtonLink>
            }
          />
        </BentoTile>
      ) : (
        <div className="stagger-in grid grid-cols-1 gap-3 lg:grid-cols-12 lg:gap-4">
          <div className="min-w-0 lg:col-span-8">
            {problems.length === 1 && (
              <Banner tone="warning" role="alert" className="mb-4" title={problemSentence(problems[0], people)}>
                <Link href={`/wallet/${problems[0].doc.id}`} className="font-semibold whitespace-nowrap text-olive-700 underline underline-offset-4">
                  View {problems[0].doc.type === "passport" ? "passport" : problems[0].doc.title}
                </Link>
              </Banner>
            )}
            {problems.length > 1 && (
              <Banner tone="warning" role="alert" className="mb-4" title={`${problems.length} documents need attention before you travel.`}>
                <ul className="mt-1 flex flex-col gap-1.5">
                  {problems.map((p) => (
                    <li key={p.doc.id}>
                      {problemSentence(p, people)}{" "}
                      <Link href={`/wallet/${p.doc.id}`} className="font-semibold whitespace-nowrap text-olive-700 underline underline-offset-4">
                        View
                      </Link>
                    </li>
                  ))}
                </ul>
              </Banner>
            )}

            <Input
              label="Search documents"
              hideLabel
              type="search"
              placeholder="Search documents, numbers, trips"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              leading={<Search className="size-[18px]" strokeWidth={1.5} />}
              autoComplete="off"
            />

            <Tabs
              idBase={tabsId}
              label="Wallet sections"
              value={tab}
              onChange={setTab}
              className="mt-4 mb-3"
              tabs={[
                { value: "documents", label: "Documents", count: count("documents") },
                { value: "bookings", label: "Bookings", count: count("bookings") },
                { value: "ids", label: "IDs", count: count("ids") },
                { value: "loyalty", label: "Loyalty", count: count("loyalty") },
              ]}
            />

            <div {...tabPanelProps(tabsId, tab)}>
              {list.length > 0 ? (
                <div className="grid grid-cols-1 gap-6">
                  {folders.map((f) => (
                    <PersonFolder key={f.key} folder={f}>
                      {f.docs.map((d) => (
                        <DocRow key={d.id} doc={d} folderName={f.name} today={today} tripName={tripName(d.tripId)} warn={warnIds.has(d.id)} />
                      ))}
                    </PersonFolder>
                  ))}
                </div>
              ) : query ? (
                <EmptyState
                  compact
                  illustration={null}
                  title={`Nothing matches “${q.trim()}”.`}
                  body="Try a document name, the last 4 digits or a trip."
                  action={
                    <Button variant="secondary" size="sm" onClick={() => setQ("")}>
                      Clear search
                    </Button>
                  }
                />
              ) : (
                <EmptyState compact illustration="passport" title={TAB_EMPTY[tab]} action={addButton} />
              )}
            </div>
          </div>

          <aside className="grid grid-cols-1 content-start gap-3 lg:col-span-4 lg:gap-4" aria-label="Wallet shortcuts">
            <BentoTile tone="olive" wash="dark">
              <h2 className="text-xl text-white">Add a document</h2>
              <p className="mt-1 text-sm text-white/80">Scan it, check the details and save it under the person it belongs to.</p>
              <div className="mt-4 grid grid-cols-1 gap-2">
                {[
                  { href: "/wallet/add?method=scan", label: "Scan with camera", Icon: Camera },
                  { href: "/wallet/add?method=upload", label: "Upload a file", Icon: FileUp },
                  { href: "/wallet/add?method=manual", label: "Add manually", Icon: PenLine },
                ].map(({ href, label, Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    className="flex h-11 items-center gap-3 rounded-sm bg-white/10 px-3 text-sm font-medium text-white transition-colors duration-fast hover:bg-white/20"
                  >
                    <Icon aria-hidden className="size-[18px]" strokeWidth={1.75} />
                    {label}
                  </Link>
                ))}
              </div>
            </BentoTile>

            <BentoTile>
              <TileHeader title="Check before you travel" />
              {problems.length === 0 && soon.length === 0 ? (
                <p className="text-sm text-ink-3">Everything is valid for your trips, and nothing expires in the next 6 months.</p>
              ) : (
                <ul className="grid grid-cols-1 gap-2.5">
                  {problems.map((p) => (
                    <li key={p.doc.id}>
                      <Link href={`/wallet/${p.doc.id}`} className="block text-sm hover:underline">
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="truncate font-medium text-ink">{docNameFor(p.doc, people)}</span>
                          <span className="shrink-0 text-ink-2 tabular">{formatDate(p.doc.expiresAt!)}</span>
                        </span>
                        <span className="block text-warning">
                          {p.reason === "passport" ? `Under 6 months after ${p.trip.destination.city}` : `Expires before ${p.trip.destination.city} ends`}
                        </span>
                      </Link>
                    </li>
                  ))}
                  {soon.map((d) => (
                    <li key={d.id}>
                      <Link href={`/wallet/${d.id}`} className="flex items-baseline justify-between gap-3 text-sm hover:underline">
                        <span className="truncate font-medium text-ink">{docNameFor(d, people)}</span>
                        <span className="shrink-0 text-ink-2 tabular">{formatDate(d.expiresAt!)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </BentoTile>
          </aside>
        </div>
      )}
    </>
  );
}

function PersonFolder({ folder, children }: { folder: Folder; children: ReactNode }) {
  const id = useId();
  const other = folder.key.startsWith("name:");
  const n = folder.docs.length;
  return (
    <section aria-labelledby={id}>
      <div className="mb-2 flex items-center gap-3">
        <Avatar name={folder.name} size={36} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 id={id} className="truncate font-sans text-base font-semibold text-ink">
            {folder.name}
            {folder.key === ME && <span className="font-normal text-ink-2"> (you)</span>}
          </h2>
          <p className="text-sm text-ink-2 tabular">{n === 0 ? "No documents yet" : n === 1 ? "1 document" : `${n} documents`}</p>
        </div>
        <ButtonLink href={`/wallet/add?for=${other ? "other" : folder.key}`} size="sm" variant="ghost" aria-label={`Add a document for ${folder.name}`} icon={<Plus aria-hidden className="size-4" strokeWidth={2} />}>
          Add
        </ButtonLink>
      </div>
      {n > 0 && <RowList className="tile-wash tile-wash-auto rounded-lg border border-line bg-surface px-3 shadow-card lg:px-4">{children}</RowList>}
    </section>
  );
}

function WalletSkeleton() {
  return (
    <LoadingBlock label="Loading your wallet">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:gap-4">
        <div className="lg:col-span-8">
          <Skeleton className="h-11 rounded-sm" />
          <Skeleton className="mt-4 h-11 w-2/3" />
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="mt-3 h-16" />
          ))}
        </div>
        <div className="hidden gap-4 lg:col-span-4 lg:grid lg:content-start">
          <Skeleton className="h-56 rounded-lg" />
          <Skeleton className="h-32 rounded-lg" />
        </div>
      </div>
    </LoadingBlock>
  );
}
