"use client";
// WL2 · Add document — PROTOTYPE_SPEC §7-I. Three tiles: Scan with camera (mobile: capture="environment";
// desktop: “Use your phone” + upload fallback), Upload a file (PDF/JPG/PNG, drag & drop), Add manually (form).
// After scan/upload: ~1.5 s → WL3. Errors: upload failed [Try again], file too large. Leaving cancels the read, so
// coming back always offers a new attempt. `?for=` (me, a companion's id, other): whose folder it was opened from.
import { useEffect, useRef, useState, type DragEvent, type FormEvent, type RefObject } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Camera, FileUp, PenLine, Smartphone, type LucideIcon } from "lucide-react";
import type { WalletDocType } from "@/lib/types";
import { cn } from "@/lib/cn";
import { Button } from "@/components/Button";
import { ErrorState } from "@/components/Feedback";
import { Input, Select } from "@/components/Field";
import { BentoTile } from "@/components/Layout";
import { useMediaQuery } from "@/components/Overlay";
import { InnerHeader } from "@/components/shell/Headers";
import { MESSAGES, ServiceError } from "@/services/core";
import { tripsService } from "@/services/trips";
import { MAX_UPLOAD_MB, docTypeTitle, setScanDraft, walletService } from "@/services/wallet";
import { useAction, useQuery } from "@/services/useQuery";
import { newId } from "@/lib/ids";
import { ME } from "@/lib/people";
import { useReviewState } from "../_shared/hooks";
import { PersonFields, holderError, usePeople, whoFor, type Who } from "../_shared/people";
import { DOC_TYPES, DocThumb, savedHref } from "../_shared/WalletParts";
import { useBrandName } from "@/store/brand";
import { TextReveal } from "@/components/TextReveal";

type Method = "scan" | "upload" | "manual";
type PickedFile = { name: string; size: number; previewUrl?: string; file?: File; sample?: boolean };
type Phase =
  | { kind: "idle" }
  | { kind: "reading"; file: PickedFile }
  | { kind: "failed"; file: PickedFile; message: string }
  | { kind: "rejected"; title: string; body: string };

const ACCEPT = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";
const MB = 1024 * 1024;

// Brief [A]: demo aid so presenters can run S8 without real files.
const SAMPLES: { label: string; file: PickedFile }[] = [
  { label: "Passport", file: { name: "passport-scan.jpg", size: 1.8 * MB, sample: true } },
  { label: "Boarding pass", file: { name: "boarding-pass-AA124.pdf", size: 0.3 * MB, sample: true } },
  { label: "Unknown file", file: { name: "IMG_2048.jpg", size: 2.4 * MB, sample: true } },
  { label: "Large file", file: { name: "scan-full-resolution.png", size: 24 * MB, sample: true } },
];

export function WL2AddDocument() {
  const brandName = useBrandName();
  const router = useRouter();
  const params = useSearchParams();
  const review = useReviewState();
  const tripParam = params.get("trip") ?? undefined;
  const typeParam = params.get("type") as WalletDocType | null;
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const person = params.get("for") ?? ME;
  const m = params.get("method");
  const fromUrl: Method | null = m === "scan" || m === "upload" || m === "manual" ? m : typeParam ? "manual" : null;
  const [chosen, setMethod] = useState<Method | null>(null);
  const method = chosen ?? fromUrl;
  const [formKey, setFormKey] = useState(0);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [dragging, setDragging] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Opened from a trip (T2 Documents, HT “Already booked?”): saving lands on that trip's Documents tab [A].
  const done = () => {
    setFormKey((k) => k + 1); // this screen can stay mounted: the next document starts blank
    router.push(savedHref(tripParam));
  };

  // Each read has a number; leaving or cancelling moves on to the next one, so a late answer is ignored.
  const readId = useRef(0);
  const stop = () => {
    readId.current++;
    setPhase({ kind: "idle" });
  };
  useEffect(
    () => () => {
      readId.current++;
      setPhase({ kind: "idle" });
      setMethod(null);
    },
    [],
  );

  // Review states (/dev/screens).
  const forced: Phase | null =
    review === "reading"
      ? { kind: "reading", file: SAMPLES[0].file }
      : review === "upload-failed"
        ? { kind: "failed", file: SAMPLES[0].file, message: "Check your connection and try again." }
        : review === "too-large"
          ? tooLarge(SAMPLES[3].file)
          : null;
  const view = forced ?? phase;

  useEffect(() => {
    if (method && method !== "upload") panelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [method]);

  async function read(file: PickedFile) {
    if (file.size > MAX_UPLOAD_MB * MB) return setPhase(tooLarge(file));
    const id = ++readId.current;
    setPhase({ kind: "reading", file });
    try {
      const detected = await walletService.read(file, person);
      if (id !== readId.current) {
        if (file.previewUrl) URL.revokeObjectURL(file.previewUrl);
        return;
      }
      if (tripParam) detected.tripId = tripParam;
      setScanDraft({ id: newId("draft"), file: file.file, sample: !!file.sample, fileName: file.name, size: file.size, previewUrl: file.previewUrl, detected, tripHint: tripParam });
      router.push(tripParam ? `/wallet/review?trip=${tripParam}` : "/wallet/review");
    } catch (e) {
      if (id !== readId.current) return;
      const offline = e instanceof ServiceError && e.code === "offline";
      setPhase({ kind: "failed", file, message: offline ? MESSAGES.offline : "Check your connection and try again." });
    }
  }

  function pick(f: File | undefined) {
    if (!f) return;
    const okType = /\.(pdf|jpe?g|png)$/i.test(f.name) || ["application/pdf", "image/jpeg", "image/png"].includes(f.type);
    if (!okType)
      return setPhase({ kind: "rejected", title: "We can't read that file type.", body: "Use a PDF, JPG or PNG." });
    const previewUrl = f.type.startsWith("image/") ? URL.createObjectURL(f) : undefined;
    void read({ name: f.name, size: f.size, previewUrl, file: f });
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    pick(e.dataTransfer.files?.[0]);
  };

  const chooseScan = () => {
    setMethod("scan");
    if (!isDesktop) cameraRef.current?.click();
  };
  const chooseUpload = () => {
    setMethod("upload");
    uploadRef.current?.click();
  };

  // ---- reading / error views replace the chooser ----
  if (view.kind !== "idle")
    return (
      <div className="mx-auto max-w-3xl">
        <InnerHeader title="Add document" back={view.kind === "reading" ? false : "/wallet"} />
        {view.kind === "reading" ? (
          <Reading file={view.file} onCancel={stop} />
        ) : view.kind === "failed" ? (
          <BentoTile>
            <ErrorState
              title="Upload failed."
              body={view.message}
              onRetry={() => void read(view.file)}
              secondary={
                <Button variant="ghost" onClick={() => setPhase({ kind: "idle" })}>
                  Choose another file
                </Button>
              }
            />
          </BentoTile>
        ) : (
          <BentoTile>
            <ErrorState
              title={view.title}
              body={view.body}
              onRetry={() => {
                setPhase({ kind: "idle" });
                if (review !== "too-large") setTimeout(() => uploadRef.current?.click(), 0);
              }}
              retryLabel="Choose another file"
            />
          </BentoTile>
        )}
        <HiddenInputs cameraRef={cameraRef} uploadRef={uploadRef} onPick={pick} />
      </div>
    );

  return (
    <div className="mx-auto max-w-4xl" onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
      <InnerHeader title="Add document" back="/wallet" />
      <TextReveal as="h2" className="text-[1.75rem] leading-tight text-balance lg:hidden">Add a document</TextReveal>
      <p className="mt-2 max-w-[60ch] text-base text-ink-2 lg:-mt-3">Scan it, upload it or type it in. You check everything before it&rsquo;s saved.</p>

      <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4">
        <OptionTile Icon={Camera} title="Scan with camera" body={isDesktop ? "Use your phone, or upload a photo." : "Take a photo of the document."} selected={method === "scan"} onClick={chooseScan} />
        <OptionTile
          Icon={FileUp}
          title="Upload a file"
          body={isDesktop ? "PDF, JPG or PNG. Drop it here or browse." : "PDF, JPG or PNG."}
          selected={method === "upload" || dragging}
          onClick={chooseUpload}
          onDragEnter={() => setDragging(true)}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          dropLabel={dragging ? "Drop to upload" : undefined}
        />
        <OptionTile Icon={PenLine} title="Add manually" body="Type the details yourself." selected={method === "manual"} onClick={() => setMethod("manual")} />
      </div>

      <div ref={panelRef} className="scroll-mt-20">
        {method === "scan" && isDesktop && (
          <BentoTile wash="mist" className="mt-4 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <span aria-hidden className="flex size-14 shrink-0 items-center justify-center rounded-full bg-olive-100 text-olive-700">
              <Smartphone className="size-6" strokeWidth={1.5} />
            </span>
            <div className="flex-1">
              <h3 className="font-sans text-base font-semibold">Use your phone</h3>
              <p className="mt-0.5 text-sm text-ink-2">Open {brandName} on your phone, go to Wallet and tap Scan. It shows up here when it&rsquo;s saved.</p>
            </div>
            <Button variant="secondary" onClick={() => uploadRef.current?.click()}>
              Upload a photo instead
            </Button>
          </BentoTile>
        )}
        {method === "manual" && <ManualForm key={formKey} tripId={tripParam} person={person} initialType={typeParam ?? "passport"} onSaved={done} />}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-dashed border-line-strong pt-4">
        <span className="stamp text-ink-3">Demo</span>
        <span className="text-sm text-ink-3">Try a sample:</span>
        {SAMPLES.map((s) => (
          <button key={s.label} type="button" onClick={() => void read(s.file)} className="text-sm font-medium text-olive-700 underline-offset-4 hover:underline">
            {s.label}
          </button>
        ))}
      </div>

      <HiddenInputs cameraRef={cameraRef} uploadRef={uploadRef} onPick={pick} />
    </div>
  );
}


function tooLarge(file: PickedFile): Phase {
  return { kind: "rejected", title: "That file is too large.", body: `${file.name} is ${(file.size / MB).toFixed(0)} MB. Files can be up to ${MAX_UPLOAD_MB} MB. Try a photo or a smaller PDF.` };
}

function HiddenInputs({
  cameraRef,
  uploadRef,
  onPick,
}: {
  cameraRef: RefObject<HTMLInputElement | null>;
  uploadRef: RefObject<HTMLInputElement | null>;
  onPick: (f: File | undefined) => void;
}) {
  return (
    <>
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { onPick(e.target.files?.[0]); e.target.value = ""; }} />
      <input ref={uploadRef} type="file" accept={ACCEPT} className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { onPick(e.target.files?.[0]); e.target.value = ""; }} />
    </>
  );
}

function OptionTile({
  Icon,
  title,
  body,
  selected,
  onClick,
  onDragEnter,
  onDragLeave,
  onDrop,
  dropLabel,
}: {
  Icon: LucideIcon;
  title: string;
  body: string;
  selected: boolean;
  onClick: () => void;
  onDragEnter?: () => void;
  onDragLeave?: () => void;
  onDrop?: (e: DragEvent) => void;
  dropLabel?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      onDragEnter={onDragEnter}
      onDragOver={(e) => onDrop && e.preventDefault()}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn(
        "tile-wash tile-wash-auto flex items-center gap-4 rounded-lg border bg-surface p-4 text-left shadow-card transition-[border-color,box-shadow,background-color] duration-fast lg:min-h-48 lg:flex-col lg:items-start lg:gap-8 lg:p-6",
        selected ? "border-olive-600 ring-[3px] ring-olive-200" : "border-line hover:border-line-strong hover:shadow-lift",
        onDrop && !selected && "lg:border-dashed lg:border-line-strong",
        dropLabel && "bg-olive-50",
      )}
    >
      <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-full bg-olive-100 text-olive-700">
        <Icon className="size-[22px]" strokeWidth={1.5} />
      </span>
      <span>
        <span className="block text-base font-semibold text-ink lg:text-lg">{dropLabel ?? title}</span>
        <span className="mt-0.5 block text-sm text-ink-2">{body}</span>
      </span>
    </button>
  );
}

function Reading({ file, onCancel }: { file: PickedFile; onCancel: () => void }) {
  return (
    <div role="status" aria-live="polite" className="mx-auto flex max-w-sm flex-col items-center py-10 text-center lg:py-16">
      <DocThumb type={null} previewUrl={file.previewUrl} label={`Preview of ${file.name}`} className="w-64 [--scan-h:180px]">
        <span aria-hidden className="absolute inset-x-0 top-0 h-10 bg-linear-to-b from-transparent via-olive-300/40 to-olive-500/50 motion-safe:animate-scan motion-reduce:opacity-0" />
      </DocThumb>
      <h2 className="mt-8 text-2xl">{file.sample ? "Reading your document…" : "Preparing your document…"}</h2>
      <p className="mt-2 text-sm text-ink-2">{file.sample ? "Finding the name, number and expiry date." : "You add the name, number and expiry date next."}</p>
      <p className="mt-3 max-w-full truncate font-mono text-xs text-ink-3">{file.name}</p>
      <Button variant="ghost" className="mt-4" onClick={onCancel}>Cancel</Button>
    </div>
  );
}

function ManualForm({ tripId, person, initialType, onSaved }: { tripId?: string; person: string; initialType: WalletDocType; onSaved: () => void }) {
  const people = usePeople();
  const [edited, setWho] = useState<Who | null>(null);
  const who = edited ?? whoFor(person, people);
  const trips = useQuery("trips", tripsService.list);
  const add = useAction(walletService.add);
  const [type, setType] = useState<WalletDocType>(initialType);
  const [title, setTitle] = useState(docTypeTitle(initialType));
  const [titleTouched, setTitleTouched] = useState(false);
  const [number, setNumber] = useState("");
  const [expires, setExpires] = useState("");
  const [errors, setErrors] = useState<{ title?: string; holder?: string; number?: string }>({});
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const numberRef = useRef<HTMLInputElement>(null);
  const trip = trips.status === "success" ? trips.data.find((t) => t.id === tripId) : undefined;

  const onType = (t: WalletDocType) => {
    setType(t);
    if (!titleTouched) setTitle(docTypeTitle(t));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next = { title: title.trim() ? undefined : "Give it a name.", holder: holderError(who), number: number.trim() ? undefined : "Add the document or confirmation number." };
    setErrors(next);
    if (next.title) return titleRef.current?.focus();
    if (next.holder) return formRef.current?.querySelector<HTMLInputElement>("[data-holder] input")?.focus();
    if (next.number) return numberRef.current?.focus();
    const id = await add.run({ type, title, ...who, numberFull: number, expiresAt: expires || undefined, tripId });
    if (id) {
      toast.success("Saved to your wallet.");
      onSaved();
    }
  };

  return (
    <BentoTile className="mt-4">
      <form ref={formRef} onSubmit={submit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <h3 className="font-sans text-base font-semibold sm:col-span-2">Document details</h3>
        <PersonFields people={people} value={who} onChange={setWho} error={errors.holder} />
        <Select label="Type" value={type} onChange={(e) => onType(e.target.value as WalletDocType)}>
          {DOC_TYPES.map((d) => (
            <option key={d.value} value={d.value}>{d.label}</option>
          ))}
        </Select>
        <Input ref={titleRef} label="Title" value={title} onChange={(e) => { setTitle(e.target.value); setTitleTouched(true); }} error={errors.title} />
        <Input ref={numberRef} label="Number" value={number} onChange={(e) => setNumber(e.target.value)} error={errors.number} helper="We only show the last 4 digits." className="[&_input]:font-mono" autoComplete="off" spellCheck={false} />
        <Input label="Expires" type="date" optional value={expires} onChange={(e) => setExpires(e.target.value)} />
        {trip && <p className="text-sm text-ink-2 sm:col-span-2">It&rsquo;ll be linked to your {trip.destination.city} trip.</p>}
        {add.error && <p role="alert" className="text-sm text-danger sm:col-span-2">{add.error}</p>}
        <div className="flex justify-end sm:col-span-2">
          <Button type="submit" loading={add.pending} className="w-full sm:w-auto">
            Save to wallet
          </Button>
        </div>
      </form>
    </BentoTile>
  );
}
