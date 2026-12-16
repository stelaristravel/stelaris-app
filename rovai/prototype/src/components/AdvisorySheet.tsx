"use client";
// AD1 · Travel advisory sheet (PROTOTYPE_SPEC §7-L): level stamp, country, summary, date updated,
// [Read on travel.state.gov] and, always, “Informational. Check official sources before you travel.”
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { formatDate } from "@/lib/format";
import { advisoriesService } from "@/services/advisories";
import { useQuery } from "@/services/useQuery";
import { buttonClass } from "./Button";
import { ErrorState, LoadingBlock, Skeleton } from "./Feedback";
import { Sheet } from "./Overlay";
import { AdvisoryStamp } from "./Stamp";

export function AdvisorySheet({ destinationId, open, onClose }: { destinationId: string; open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Travel advisory" size="sm">
      <AdvisoryBody destinationId={destinationId} />
    </Sheet>
  );
}

function AdvisoryBody({ destinationId }: { destinationId: string }) {
  const a = useQuery(`advisory:${destinationId}`, () => advisoriesService.forDestination(destinationId));
  if (a.status === "loading")
    return (
      <LoadingBlock label="Loading the advisory">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="mt-4 h-16 w-full" />
      </LoadingBlock>
    );
  if (a.status === "error") return <ErrorState body={a.error} onRetry={a.retry} />;
  const d = a.data;
  return (
    <div>
      <AdvisoryStamp level={d.level} long />
      <p className="mt-4 text-sm text-ink-3">{d.country}</p>
      <p className="mt-1 text-base text-ink">{d.summary}</p>
      <p className="mt-3 text-sm text-ink-3 tabular">Updated {formatDate(d.updated)} · U.S. Department of State</p>
      <a href={d.url} target="_blank" rel="noopener noreferrer" className={buttonClass({ block: true }) + " mt-6"}>
        Read on travel.state.gov
        <ExternalLink aria-hidden className="size-4" strokeWidth={1.75} />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
      <p className="mt-4 rounded-md bg-sunken px-4 py-3 text-sm text-ink-2">Informational. Check official sources before you travel.</p>
    </div>
  );
}

/**
 * AD1 from a link (notifications, S7): any route with `?advisory=<destinationId>` opens the sheet;
 * closing it drops the parameter. Mounted once by the app shell, inside Suspense.
 */
export function AdvisoryFromQuery() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const id = params.get("advisory");
  if (!id) return null;
  const close = () => {
    const next = new URLSearchParams(params.toString());
    next.delete("advisory");
    const q = next.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  };
  return <AdvisorySheet destinationId={id} open onClose={close} />;
}
