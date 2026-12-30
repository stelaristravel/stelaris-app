"use client";
// The photo or PDF saved with a document (WL4). Hidden until asked for, and hidden again on leaving the screen.
import { useEffect, useState, type ReactNode } from "react";
import { ExternalLink, Eye, EyeOff } from "lucide-react";
import type { WalletDoc } from "@/lib/types";
import { loadScan } from "@/lib/scanStore";
import { Button } from "@/components/Button";

type State = { kind: "hidden" } | { kind: "loading" } | { kind: "missing" } | { kind: "shown"; url: string };

/** `cover`: what stands in for the photo while it's hidden. */
export function ScanView({ scan, title, cover }: { scan: NonNullable<WalletDoc["scan"]>; title: string; cover?: ReactNode }) {
  const [state, setState] = useState<State>({ kind: "hidden" });
  const url = state.kind === "shown" ? state.url : null;

  useEffect(() => {
    if (!url) return;
    return () => {
      URL.revokeObjectURL(url);
      setState({ kind: "hidden" });
    };
  }, [url]);

  const show = async () => {
    setState({ kind: "loading" });
    const blob = await loadScan(scan.id).catch(() => undefined);
    setState(blob ? { kind: "shown", url: URL.createObjectURL(blob) } : { kind: "missing" });
  };
  const what = scan.kind === "pdf" ? "PDF" : "photo";

  return (
    <div>
      {url && scan.kind === "image" ? (
        // eslint-disable-next-line @next/next/no-img-element -- a private blob from this device, never optimized
        <img src={url} alt={`Photo of ${title}`} className="mb-3 max-h-[70dvh] w-full rounded-md border border-line bg-sunken object-contain" />
      ) : (
        cover && <div className="mb-3">{cover}</div>
      )}
      {state.kind === "missing" && (
        <p role="alert" className="mb-3 text-sm text-danger">
          The {what} isn&rsquo;t on this device anymore. The details are still here.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {url && scan.kind === "pdf" && (
          <a href={url} target="_blank" rel="noopener" className="inline-flex h-11 items-center gap-2 rounded-sm px-3 font-semibold text-olive-700 underline underline-offset-4">
            Open PDF
            <ExternalLink aria-hidden className="size-4" strokeWidth={1.75} />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
        {url ? (
          <Button variant="secondary" size="sm" icon={<EyeOff aria-hidden className="size-4" strokeWidth={1.75} />} onClick={() => setState({ kind: "hidden" })}>
            Hide {what}
          </Button>
        ) : (
          state.kind !== "missing" && (
            <Button variant="secondary" size="sm" loading={state.kind === "loading"} icon={<Eye aria-hidden className="size-4" strokeWidth={1.75} />} onClick={show}>
              Show {what}
            </Button>
          )
        )}
      </div>
      <p className="mt-2 text-sm text-ink-3">Saved only in this browser, on this device.</p>
    </div>
  );
}
