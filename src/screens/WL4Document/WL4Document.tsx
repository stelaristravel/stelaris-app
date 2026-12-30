"use client";
// WL4 · Document detail — PROTOTYPE_SPEC §7-I. Large preview, fields, copy beside numbers, “Added by Rovai”.
// [Share] (mock) · [Edit] · (Delete) with confirm. Boarding pass: full-screen “Show at the gate” with high contrast.
import Link from "next/link";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Copy, Link2, Maximize2, Pencil, Plane, Share2, Trash2, X } from "lucide-react";
import type { WalletDoc } from "@/lib/types";
import { cn } from "@/lib/cn";
import { personKey } from "@/lib/people";
import { formatDate, maskNumber } from "@/lib/format";
import { HoldToRevealButton, useHoldToReveal } from "@/components/HoldToReveal";
import { AIRPORTS } from "@/mocks/airports";
import { DESTINATIONS } from "@/mocks/destinations";
import { Button, IconButton } from "@/components/Button";
import { ErrorState, LoadingBlock, Skeleton } from "@/components/Feedback";
import { Input, Select, Switch } from "@/components/Field";
import { BentoTile, RouteLine } from "@/components/Layout";
import { ConfirmDialog, Sheet, useModal } from "@/components/Overlay";
import { Stamp } from "@/components/Stamp";
import { InnerHeader } from "@/components/shell/Headers";
import { tripsService } from "@/services/trips";
import { walletService } from "@/services/wallet";
import { useAction, useQuery } from "@/services/useQuery";
import { flightToday } from "@/lib/travel";
import { useNowTime, useReviewState, useRouteId, useToday } from "../_shared/hooks";
import { PassNotification } from "../_shared/PassNotification";
import { PersonFields, holderError, usePeople, type Who } from "../_shared/people";
import { ScanView } from "../_shared/ScanView";
import { DocThumb, ExpiryStamp, docTypeLabel, expiryState } from "../_shared/WalletParts";
import { useBrandName, useBranded } from "@/store/brand";

export function WL4Document() {
  const review = useReviewState();
  const routeId = useRouteId("docId");
  // `?gate=1` (H1 check-in banner, S6): open straight into the gate view, boarding pass in one tap.
  const gate = useSearchParams().get("gate") === "1";
  // Review state “boarding-pass” shows the seeded AA123 pass with the gate view open.
  const id = review === "boarding-pass" ? "doc-bp-aa123" : routeId;
  const doc = useQuery(`wallet:${id}`, () => walletService.get(id));

  if (review === "loading" || doc.status === "loading")
    return (
      <LoadingBlock label="Loading document">
        <Skeleton className="mb-6 h-10 w-1/2" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <Skeleton className="aspect-[1.42] rounded-md" />
          <Skeleton className="h-72 rounded-lg" />
        </div>
      </LoadingBlock>
    );
  if (doc.status === "error")
    return (
      <>
        <InnerHeader title="Document" back="/wallet" />
        <ErrorState title="We couldn't find that document." body="It may have been deleted." onRetry={doc.retry} secondary={<Link href="/wallet" className="inline-flex h-11 items-center px-4 font-semibold text-olive-700">Go to Wallet</Link>} />
      </>
    );
  const data: WalletDoc = review === "added-by-rovai" ? { ...doc.data, addedBy: "rovai" } : doc.data;
  return <Detail key={data.id} doc={data} gateOpen={review === "boarding-pass" || (gate && data.type === "boarding_pass")} />;
}

function Detail({ doc, gateOpen }: { doc: WalletDoc; gateOpen: boolean }) {
  const branded = useBranded();
  const brandName = useBrandName();
  const router = useRouter();
  const today = useToday();
  const trips = useQuery("trips", tripsService.list);
  const remove = useAction(walletService.remove);
  const hold = useHoldToReveal();
  const showNumber = hold.shown;
  const [open, setOpen] = useState<null | "share" | "edit" | "delete">(null);
  // The gate view lives in the URL: the notification, the check-in banner and the back button all work on it,
  // also when this screen was already open.
  const [previewClosed, setPreviewClosed] = useState(false);
  const review = useReviewState();
  const gateShown = gateOpen && !(review && previewClosed);
  const openGate = () => {
    setPreviewClosed(false);
    router.replace(`/wallet/${doc.id}?${review ? `state=${review}&` : ""}gate=1`, { scroll: false });
  };
  const closeGate = () => (review ? setPreviewClosed(true) : router.replace(`/wallet/${doc.id}`, { scroll: false }));
  const nowTime = useNowTime();
  const fliesToday = trips.status === "success" && flightToday(trips.data, [doc], today, nowTime) !== null;
  const trip = trips.status === "success" && doc.tripId ? trips.data.find((t) => t.id === doc.tripId) : undefined;
  const state = expiryState(doc, today);
  const isPass = doc.type === "boarding_pass";
  const full = doc.numberFull ?? doc.number;
  const masked = doc.number.startsWith("••••");

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied.`);
    } catch {
      toast.error("Couldn't copy. Select the number and copy it instead.");
    }
  };

  const onDelete = async () => {
    if (await remove.run(doc.id)) {
      setOpen(null);
      toast.success(`${doc.title} deleted.`);
      router.push("/wallet");
    }
  };

  const meta = Object.entries(doc.meta ?? {});
  const thumb = <DocThumb type={doc.type} previewUrl={doc.fileThumb} label={`${doc.title} preview`} className="mx-auto max-w-sm lg:max-w-none" />;

  return (
    <div className="mx-auto max-w-5xl">
      <InnerHeader title={doc.title} sub={docTypeLabel(doc.type)} back="/wallet" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
        {/* Preview */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          {isPass ? (
            <BoardingPass doc={doc} />
          ) : (
            <>
              {!doc.scan && thumb}
              {!doc.fileThumb && !doc.scan && <p className="mt-3 text-center text-sm text-ink-3 lg:text-left">No scan attached. Details only.</p>}
            </>
          )}
          {isPass && (
            <Button block className="mt-4" icon={<Maximize2 aria-hidden className="size-[18px]" strokeWidth={1.75} />} onClick={openGate}>
              Show at the gate
            </Button>
          )}
          {doc.scan && <div className={cn(isPass && "mt-4")}><ScanView key={doc.scan.id} scan={doc.scan} title={doc.title} cover={isPass ? undefined : thumb} /></div>}
          {isPass && fliesToday && <PassNotification docId={doc.id} className="mt-3" />}
        </div>

        {/* Fields */}
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {doc.addedBy === "rovai" && <Stamp tone="olive">Added by {brandName}</Stamp>}
            <ExpiryStamp state={state} expiresAt={doc.expiresAt} />
            {trip && (
              <Link href={`/trips/${trip.id}?tab=documents`} className="rounded-xs">
                <Stamp tone="sand" icon={<Plane aria-hidden className="size-3" strokeWidth={1.75} />}>{trip.destination.city}</Stamp>
              </Link>
            )}
          </div>

          <BentoTile>
            <dl className="divide-y divide-line">
              <Field label="Name">{doc.holder || "—"}</Field>
              <Field
                label={isPass || doc.type === "booking" ? "Confirmation" : "Number"}
                action={
                  <div className="flex items-center gap-1">
                    {masked && doc.numberFull && (
                      <HoldToRevealButton hold={hold} />
                    )}
                    <IconButton label={`Copy ${isPass || doc.type === "booking" ? "confirmation" : "number"}`} onClick={() => copy(full, isPass || doc.type === "booking" ? "Confirmation" : "Number")}>
                      <Copy className="size-[18px]" strokeWidth={1.5} />
                    </IconButton>
                  </div>
                }
              >
                <span key={showNumber ? "full" : "masked"} aria-live="polite" className={cn("font-mono", showNumber && "swap-in")}>
                  {showNumber ? full : doc.number}
                </span>
              </Field>
              {doc.issuedBy && <Field label="Issued by">{branded(doc.issuedBy)}</Field>}
              {doc.expiresAt && (
                <Field label="Expires">
                  <span className="tabular">{formatDate(doc.expiresAt)}</span>
                </Field>
              )}
              {meta
                .filter(([k]) => !(isPass && ["Flight", "From", "To", "Date", "Boarding", "Gate", "Seat", "Group"].includes(k)))
                .map(([k, v]) => (
                  <Field key={k} label={k}>{v}</Field>
                ))}
              <Field label="Trip">
                {doc.tripId && trips.status === "loading" ? (
                  <Skeleton className="h-4 w-28" />
                ) : trip ? (
                  <Link href={`/trips/${trip.id}`} className="font-medium text-olive-700 underline-offset-4 hover:underline">
                    {trip.destination.city}
                  </Link>
                ) : (
                  <span className="text-ink-3">Not linked</span>
                )}
              </Field>
              <Field label="Added">
                <span className="tabular">{formatDate(doc.addedAt.slice(0, 10))}</span>
                {doc.addedBy === "rovai" && <span className="text-ink-3"> · filed by your {brandName} team</span>}
              </Field>
            </dl>
          </BentoTile>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button variant="secondary" icon={<Share2 aria-hidden className="size-[18px]" strokeWidth={1.5} />} onClick={() => setOpen("share")}>
              Share
            </Button>
            <Button variant="secondary" icon={<Pencil aria-hidden className="size-[18px]" strokeWidth={1.5} />} onClick={() => setOpen("edit")}>
              Edit
            </Button>
            <Button variant="ghost-destructive" icon={<Trash2 aria-hidden className="size-[18px]" strokeWidth={1.5} />} onClick={() => setOpen("delete")} className="ml-auto">
              Delete
            </Button>
          </div>
        </div>
      </div>

      <ShareSheet open={open === "share"} onClose={() => setOpen(null)} doc={doc} />
      <EditSheet open={open === "edit"} onClose={() => setOpen(null)} doc={doc} />
      <ConfirmDialog
        open={open === "delete"}
        onClose={() => setOpen(null)}
        onConfirm={onDelete}
        loading={remove.pending}
        destructive
        title={`Delete ${doc.title}?`}
        body={
          <>
            It&rsquo;s removed from your wallet{trip ? ` and your ${trip.destination.city} trip` : ""}. This can&rsquo;t be undone.
            {remove.error && <span role="alert" className="mt-2 block text-danger">{remove.error}</span>}
          </>
        }
        confirmLabel="Delete"
      />
      {gateShown && <GateView doc={doc} onClose={closeGate} />}
    </div>
  );
}

function Field({ label, children, action }: { label: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center gap-4 py-2.5 first:pt-0 last:pb-0">
      <dt className="w-28 shrink-0 text-sm text-ink-3">{label}</dt>
      <dd className="min-w-0 flex-1 text-base break-words text-ink">{children}</dd>
      {action}
    </div>
  );
}

// ---- Boarding pass ----

const cityFor = (code?: string) =>
  code ? (AIRPORTS.find((a) => a.code === code)?.city ?? DESTINATIONS.find((d) => d.airportCode === code)?.city) : undefined;

/** Deterministic 2D-barcode look (PDF417-like) from the confirmation code. Decorative stand-in. */
function Barcode({ value, contrast }: { value: string; contrast?: boolean }) {
  const cols = 64;
  const rows = 12;
  const cells = useMemo(() => {
    let h = 2166136261;
    for (const ch of value) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const out: [number, number][] = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        h = Math.imul(h ^ (r * 131 + c), 16777619);
        const edge = c < 3 || c >= cols - 3;
        if (edge ? c % 2 === 0 : ((h >>> 7) & 3) > 1) out.push([c, r]);
      }
    return out;
  }, [value]);
  return (
    <svg viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="none" role="img" aria-label={`Boarding barcode for ${value}`} className={cn("block h-20 w-full", contrast ? "text-black" : "text-ink")}>
      {cells.map(([c, r]) => (
        <rect key={`${c}-${r}`} x={c} y={r} width="1" height="1" fill="currentColor" />
      ))}
    </svg>
  );
}

function BoardingPass({ doc, contrast }: { doc: WalletDoc; contrast?: boolean }) {
  const branded = useBranded();
  const m = doc.meta ?? {};
  const rows: [string, string | undefined][] = [
    ["Flight", m.Flight],
    ["Date", m.Date],
    ["Boarding", m.Boarding],
    ["Gate", m.Gate],
    ["Seat", m.Seat],
    ["Group", m.Group],
  ];
  const ink = contrast ? "text-black" : "text-ink";
  const sub = contrast ? "text-black" : "text-ink-3";
  return (
    <div className={cn("overflow-hidden rounded-lg border", contrast ? "border-black bg-white" : "border-line bg-surface shadow-lift")}>
      <div className={cn("flex items-center justify-between px-5 py-3", contrast ? "border-b border-black" : "bg-olive-700 text-white")}>
        <span className="text-sm font-semibold">{doc.issuedBy ? branded(doc.issuedBy) : "Boarding pass"}</span>
        <span className={cn("stamp", contrast ? "text-black" : "text-white")}>Boarding pass</span>
      </div>
      <div className="px-5 pt-5">
        {m.From && m.To ? (
          <div className="flex items-center gap-3">
            <div>
              <p className={cn("font-mono text-4xl font-medium tracking-wider", ink)}>{m.From}</p>
              <p className={cn("text-sm", sub)}>{cityFor(m.From)}</p>
            </div>
            <div className="flex flex-1 items-center gap-2">
              <RouteLine />
              <Plane aria-hidden className={cn("size-5 shrink-0", contrast ? "text-black" : "text-olive-600")} strokeWidth={1.5} />
              <RouteLine />
            </div>
            <div className="text-right">
              <p className={cn("font-mono text-4xl font-medium tracking-wider", ink)}>{m.To}</p>
              <p className={cn("text-sm", sub)}>{cityFor(m.To)}</p>
            </div>
          </div>
        ) : (
          <p className={cn("text-2xl", ink)}>{doc.title}</p>
        )}
        <dl className="mt-5 grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)] gap-x-4 gap-y-3">
          {rows
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k}>
                <dt className={cn("text-xs", sub)}>{k}</dt>
                <dd className={cn("truncate font-mono text-base font-medium", ink)}>{v}</dd>
              </div>
            ))}
        </dl>
        <div className={cn("mt-5 flex items-end justify-between gap-3 border-t border-dashed pt-4", contrast ? "border-black" : "border-line-strong")}>
          <div className="min-w-0">
            <p className={cn("text-xs", sub)}>Passenger</p>
            <p className={cn("truncate text-base font-medium", ink)}>{doc.holder}</p>
          </div>
          <div className="text-right">
            <p className={cn("text-xs", sub)}>Confirmation</p>
            <p className={cn("font-mono text-base font-medium", ink)}>{doc.numberFull ?? doc.number}</p>
          </div>
        </div>
      </div>
      <div className="p-5">
        <Barcode value={doc.numberFull ?? doc.number} contrast={contrast} />
      </div>
    </div>
  );
}

/** Full-screen gate view: native modal dialog (focus trap, Esc), high-contrast toggle. */
function GateView({ doc, onClose }: { doc: WalletDoc; onClose: () => void }) {
  const { ref, onCancel } = useModal(onClose);
  const [contrast, setContrast] = useState(true);
  return (
    <dialog
      ref={ref}
      onCancel={onCancel}
      aria-label={`${doc.title}, gate view`}
      className={cn("fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto p-0", contrast ? "bg-white text-black" : "bg-paper text-ink")}
    >
      <div className="mx-auto flex min-h-full max-w-md flex-col px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-3">
          <Switch label="High contrast" checked={contrast} onChange={setContrast} />
          <IconButton label="Close gate view" onClick={onClose} className={contrast ? "text-black hover:bg-black/5" : undefined}>
            <X className="size-[22px]" strokeWidth={1.75} />
          </IconButton>
        </div>
        <div className="my-auto py-6">
          <BoardingPass doc={doc} contrast={contrast} />
          <p className={cn("mt-4 text-center text-sm", contrast ? "text-black" : "text-ink-2")}>Turn your screen brightness up before you scan.</p>
        </div>
      </div>
    </dialog>
  );
}

// ---- Share (mock) and Edit ----

function ShareSheet({ open, onClose, doc }: { open: boolean; onClose: () => void; doc: WalletDoc }) {
  const [expiry, setExpiry] = useState("24h");
  const create = () => {
    onClose();
    toast.success(`Share link ready. It expires in ${expiry === "24h" ? "24 hours" : expiry === "7d" ? "7 days" : "1 hour"}.`);
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`Share ${doc.title}`}
      description="Send a view-only link. The full number stays hidden."
      size="sm"
      footer={
        <Button block icon={<Link2 aria-hidden className="size-[18px]" strokeWidth={1.75} />} onClick={create}>
          Create link
        </Button>
      }
    >
      <Select label="Link expires after" value={expiry} onChange={(e) => setExpiry(e.target.value)}>
        <option value="1h">1 hour</option>
        <option value="24h">24 hours</option>
        <option value="7d">7 days</option>
      </Select>
      <p className="mt-3 text-sm text-ink-3">
        They&rsquo;ll see the title, name, <span className="font-mono">{maskNumber(doc.numberFull ?? doc.number)}</span> and expiry.
      </p>
    </Sheet>
  );
}

function EditSheet({ open, onClose, doc }: { open: boolean; onClose: () => void; doc: WalletDoc }) {
  const update = useAction(walletService.update);
  const trips = useQuery("trips", tripsService.list);
  const [title, setTitle] = useState(doc.title);
  const people = usePeople();
  const [edited, setWho] = useState<Who | null>(null);
  const key = personKey(doc, people);
  const who = edited ?? { personId: key.startsWith("name:") ? undefined : key, holder: doc.holder };
  const [number, setNumber] = useState(doc.numberFull ?? doc.number);
  const [issuedBy, setIssuedBy] = useState(doc.issuedBy ?? "");
  const [expires, setExpires] = useState(doc.expiresAt ?? "");
  const [tripId, setTripId] = useState(doc.tripId ?? "");
  const [errors, setErrors] = useState<{ title?: string; holder?: string; number?: string }>({});

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    const next = { title: title.trim() ? undefined : "Give it a name.", holder: holderError(who), number: number.trim() ? undefined : "Add the number." };
    setErrors(next);
    if (next.title || next.holder || next.number) return;
    const ok = await update.run(doc.id, { type: doc.type, title, ...who, numberFull: number, issuedBy, expiresAt: expires || undefined, tripId: tripId || undefined, meta: doc.meta });
    if (ok) {
      onClose();
      toast.success("Changes saved.");
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`Edit ${docTypeLabel(doc.type).toLowerCase()}`}
      size="md"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={() => submit()} loading={update.pending}>Save changes</Button>
        </div>
      }
    >
      <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} />
        <PersonFields people={people} value={who} onChange={setWho} error={errors.holder} />
        <Input label="Number" value={number} onChange={(e) => setNumber(e.target.value)} error={errors.number} className="[&_input]:font-mono" spellCheck={false} autoComplete="off" />
        <Input label="Issued by" optional value={issuedBy} onChange={(e) => setIssuedBy(e.target.value)} />
        <Input label="Expires" type="date" optional value={expires} onChange={(e) => setExpires(e.target.value)} />
        <Select label="Trip" optional value={tripId} onChange={(e) => setTripId(e.target.value)}>
          <option value="">Not linked</option>
          {trips.status === "success" &&
            trips.data.map((t) => (
              <option key={t.id} value={t.id}>{t.destination.city}</option>
            ))}
        </Select>
        {update.error && <p role="alert" className="text-sm text-danger sm:col-span-2">{update.error}</p>}
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}
