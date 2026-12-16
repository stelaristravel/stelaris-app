"use client";
// WL3 · Review detected info — PROTOTYPE_SPEC §7-I. Thumbnail left, detected fields right (type with a DETECTED
// stamp, name, number masked with a show toggle, issuing country, expiry, suggested trip), all editable.
// S8: unrecognized → choose the type; duplicate → [Replace] · [Keep both]. [Save to wallet] → WL1 + toast · (Discard).
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { WalletDocType } from "@/lib/types";
import { formatDate, maskNumber } from "@/lib/format";
import { Button } from "@/components/Button";
import { Chip } from "@/components/Controls";
import { Banner, LoadingBlock, Skeleton } from "@/components/Feedback";
import { Input, Select } from "@/components/Field";
import { BentoTile } from "@/components/Layout";
import { Stamp } from "@/components/Stamp";
import { InnerHeader } from "@/components/shell/Headers";
import { tripsService } from "@/services/trips";
import { docTypeTitle, setScanDraft, useScanDraft, walletService, type Detected } from "@/services/wallet";
import { useAction, useQuery } from "@/services/useQuery";
import { useReviewState, useToday } from "../_shared/hooks";
import { DOC_TYPES, DocThumb, docTypeLabel, savedHref } from "../_shared/WalletParts";
import { TextReveal } from "@/components/TextReveal";

// Review states (/dev/screens) seed a sample read so the screen renders on its own.
const SAMPLE: Record<string, { fileName: string; detected: Detected }> = {
  default: { fileName: "passport-scan.jpg", detected: { type: "passport", title: "Passport", holder: "Gonzalo Monge", numberFull: "AR9150347", issuedBy: "Argentina", expiresAt: "2036-03-02" } },
  unrecognized: { fileName: "IMG_2048.jpg", detected: { type: null, title: "", holder: "Gonzalo Monge", numberFull: "" } },
  duplicate: { fileName: "passport-scan.jpg", detected: { type: "passport", title: "Passport", holder: "Gonzalo Monge", numberFull: "AR9150347", issuedBy: "Argentina", expiresAt: "2036-03-02", duplicateOf: "doc-passport" } },
};

export function WL3ReviewDocument() {
  const router = useRouter();
  const review = useReviewState();
  // Snapshot on mount: saving clears the store, and the form must stay put while we navigate away.
  const [stored] = useState(() => useScanDraft.getState().draft);
  const sample = review ? (SAMPLE[review] ?? SAMPLE.default) : undefined;
  const draft = sample ? { ...sample, size: 0, previewUrl: undefined, tripHint: undefined } : stored;

  // Memory-only draft (brief [A]): after a refresh there is nothing to review, so start again.
  useEffect(() => {
    if (!sample && !stored) router.replace("/wallet/add");
  }, [sample, stored, router]);

  if (!draft)
    return (
      <LoadingBlock label="Loading">
        <Skeleton className="h-72 rounded-lg" />
      </LoadingBlock>
    );
  return <ReviewForm key={draft.fileName + review} draft={draft} />;
}

function ReviewForm({ draft }: { draft: { fileName: string; previewUrl?: string; detected: Detected; tripHint?: string } }) {
  const router = useRouter();
  const today = useToday();
  const trips = useQuery("trips", tripsService.list);
  const docs = useQuery("wallet", walletService.list);
  const add = useAction(walletService.add);
  const replace = useAction(walletService.replace);
  const d = draft.detected;

  const [type, setType] = useState<WalletDocType | null>(d.type);
  const [title, setTitle] = useState(d.title);
  const [titleTouched, setTitleTouched] = useState(false);
  const [holder, setHolder] = useState(d.holder);
  const [number, setNumber] = useState(d.numberFull);
  const [showNumber, setShowNumber] = useState(false);
  const [issuedBy, setIssuedBy] = useState(d.issuedBy ?? "");
  const [expires, setExpires] = useState(d.expiresAt ?? "");
  const [tripId, setTripId] = useState(d.tripId ?? "");
  const [errors, setErrors] = useState<{ type?: string; title?: string; number?: string }>({});
  const typeRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const numberRef = useRef<HTMLInputElement>(null);

  const detectedType = d.type !== null && type === d.type;
  const upcoming = useMemo(
    () => (trips.status === "success" ? trips.data.filter((t) => t.endDate >= today && t.status !== "completed") : []),
    [trips, today],
  );
  const existing = d.duplicateOf && docs.status === "success" ? docs.data.find((x) => x.id === d.duplicateOf) : undefined;
  const isDuplicate = Boolean(existing) && type === d.type;

  const onType = (t: WalletDocType) => {
    setType(t);
    setErrors((e) => ({ ...e, type: undefined }));
    if (!titleTouched) setTitle(docTypeTitle(t));
  };

  const input = () => ({
    type: type!,
    title,
    holder,
    numberFull: number,
    issuedBy,
    expiresAt: expires || undefined,
    tripId: tripId || undefined,
    fileThumb: undefined,
    meta: d.meta,
  });

  const validate = () => {
    const next = {
      type: type ? undefined : "Choose the document type.",
      title: title.trim() ? undefined : "Give it a name.",
      number: number.trim() ? undefined : "Add the document or confirmation number.",
    };
    setErrors(next);
    if (next.type) typeRef.current?.querySelector("button")?.focus();
    else if (next.title) titleRef.current?.focus();
    else if (next.number) {
      setShowNumber(true);
      numberRef.current?.focus();
    }
    return !next.type && !next.title && !next.number;
  };

  const finish = (message: string) => {
    setScanDraft(null);
    toast.success(message);
    router.push(savedHref(draft.tripHint));
  };

  const save = async () => {
    if (!validate()) return;
    if (await add.run(input())) finish("Saved to your wallet.");
  };
  const onReplace = async () => {
    if (!validate() || !existing) return;
    if (await replace.run(existing.id, input())) finish(`${docTypeLabel(existing.type)} replaced.`);
  };
  const discard = () => {
    setScanDraft(null);
    router.push("/wallet");
  };

  const pending = add.pending || replace.pending;
  const error = add.error ?? replace.error;

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-0.75rem)] max-w-5xl flex-col lg:block lg:min-h-0">
      <InnerHeader title="Review details" back="/wallet/add" />
      <TextReveal as="h2" className="text-[1.75rem] leading-tight text-balance lg:hidden">Check what we found</TextReveal>
      <p className="mt-2 max-w-[60ch] text-base text-ink-2 lg:-mt-3">Fix anything that looks off. Nothing is saved until you say so.</p>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
        {/* Thumbnail */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <div className="relative mx-auto max-w-60 lg:max-w-none">
            <DocThumb type={type} previewUrl={draft.previewUrl} label={`Preview of ${draft.fileName}`} />
            {/* The scan's result lands like a stamp on the paper (APP_HANDOFF §5.5, Wallet scan). */}
            {detectedType && (
              <Stamp tone="olive" className="stamp-in absolute -right-2 -bottom-2 -rotate-6 bg-surface shadow-card [--d:120ms]">
                Recognized
              </Stamp>
            )}
          </div>
          <p className="mt-3 truncate text-center font-mono text-xs text-ink-3 lg:text-left">{draft.fileName}</p>
        </div>

        {/* Fields */}
        <div className="min-w-0">
          {d.type === null && (
            <Banner tone="info" role="status" className="mb-5" title="We couldn't tell what this is.">
              Choose the document type.
            </Banner>
          )}
          {isDuplicate && existing && (
            <Banner tone="warning" role="status" className="mb-5" title={`This looks like a ${docTypeLabel(existing.type).toLowerCase()} you already saved.`}>
              <span className="font-mono">{existing.number}</span>
              {existing.expiresAt && <> · expires {formatDate(existing.expiresAt)}</>}. Replace it with this one, or keep both.
            </Banner>
          )}

          <BentoTile>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {d.type === null ? (
                <fieldset className="sm:col-span-2">
                  <legend className="mb-2 text-sm font-medium text-ink-2">Document type</legend>
                  <div ref={typeRef} className="flex flex-wrap gap-2">
                    {DOC_TYPES.map((t) => (
                      <Chip key={t.value} selected={type === t.value} onClick={() => onType(t.value)}>
                        {t.label}
                      </Chip>
                    ))}
                  </div>
                  {errors.type && (
                    <p role="alert" className="mt-2 text-sm text-danger">
                      {errors.type}
                    </p>
                  )}
                </fieldset>
              ) : (
                <div className="relative sm:col-span-2">
                  {detectedType && <Stamp tone="olive" className="stamp-in absolute top-0 right-0 [--d:260ms]">Detected</Stamp>}
                  <Select label="Type" value={type ?? ""} onChange={(e) => onType(e.target.value as WalletDocType)}>
                    {DOC_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </Select>
                </div>
              )}

              <Input ref={titleRef} label="Title" value={title} onChange={(e) => { setTitle(e.target.value); setTitleTouched(true); }} error={errors.title} />
              <Input label="Name" value={holder} onChange={(e) => setHolder(e.target.value)} autoComplete="off" />

              <Input
                ref={numberRef}
                label="Number"
                value={showNumber ? number : number ? maskNumber(number) : ""}
                readOnly={!showNumber}
                onFocus={() => setShowNumber(true)}
                onChange={(e) => setNumber(e.target.value)}
                error={errors.number}
                className="[&_input]:font-mono"
                autoComplete="off"
                spellCheck={false}
                trailing={
                  number ? (
                    <button type="button" onClick={() => setShowNumber((v) => !v)} aria-pressed={showNumber} className="text-sm font-semibold text-olive-700 hover:underline">
                      {showNumber ? "Hide" : "Show"}
                    </button>
                  ) : undefined
                }
              />
              <Input label="Issuing country" optional value={issuedBy} onChange={(e) => setIssuedBy(e.target.value)} />
              <Input label="Expires" type="date" optional value={expires} onChange={(e) => setExpires(e.target.value)} />

              <Select
                label="Link to a trip"
                optional
                value={tripId}
                onChange={(e) => setTripId(e.target.value)}
                helper={d.tripId && tripId === d.tripId ? "Suggested: your next trip." : undefined}
              >
                <option value="">Not linked</option>
                {upcoming.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.destination.city}
                    {t.id === d.tripId ? " (suggested)" : ""}
                  </option>
                ))}
              </Select>
            </div>
          </BentoTile>
          {error && (
            <p role="alert" className="mt-3 text-sm text-danger">
              {error}
            </p>
          )}
        </div>
      </div>

      {/* Actions: sticky on mobile, right-aligned on desktop */}
      <div className="sticky bottom-0 z-sticky -mx-4 mt-auto border-t border-line bg-paper/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm lg:static lg:mx-0 lg:mt-8 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
        <div className="flex flex-wrap items-center justify-end gap-2 lg:gap-3">
          <Button variant="ghost" onClick={discard} disabled={pending} className="mr-auto">
            Discard
          </Button>
          {isDuplicate ? (
            <>
              <Button variant="secondary" onClick={save} loading={add.pending} disabled={replace.pending}>
                Keep both
              </Button>
              <Button onClick={onReplace} loading={replace.pending} disabled={add.pending}>
                Replace
              </Button>
            </>
          ) : (
            <Button onClick={save} loading={add.pending}>
              Save to wallet
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
