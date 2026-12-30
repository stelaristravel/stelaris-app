"use client";
// Flight day: offer the boarding pass as a phone notification that opens it ready to scan (Home, boarding pass).
import { useEffect, useState } from "react";
import { BellRing, Check } from "lucide-react";
import { toast } from "sonner";
import { passNoticeState, showPassNotice, type PassNotice } from "@/lib/passNotification";
import { cn } from "@/lib/cn";
import { Button } from "@/components/Button";
import { useDb } from "@/store/db";

const TEXT: Record<PassNotice, string> = {
  ready: "Get a notification that opens this pass, ready to scan.",
  shown: "It's in your phone's notifications. Tap it at the gate. If you swipe it away, show it again here.",
  denied: "Notifications are off for this site. Turn them on in your browser settings, or use the boarding pass link at the top of the app today.",
  unsupported: "This browser can't show it as a notification. Use the boarding pass link at the top of the app today.",
};

/** `offerOnly` (Home): stays out of the way when this phone can't do it; the pass explains why. */
export function PassNotification({ docId, offerOnly, className }: { docId: string; offerOnly?: boolean; className?: string }) {
  const doc = useDb((s) => s.docs.find((d) => d.id === docId));
  const [state, setState] = useState<PassNotice | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let live = true;
    const check = () => passNoticeState(docId).then((s) => live && setState(s), () => live && setState("unsupported"));
    check();
    // Back from the lock screen or the browser settings.
    document.addEventListener("visibilitychange", check);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", check);
    };
  }, [docId]);

  if (!doc || !state || (offerOnly && (state === "denied" || state === "unsupported"))) return null;

  const show = async () => {
    setPending(true);
    try {
      const next = await showPassNotice(doc);
      setState(next);
      if (next === "shown") toast.success("Your boarding pass is in your notifications.");
    } catch {
      toast.error("We couldn't show the notification. Your pass is still here.");
    } finally {
      setPending(false);
    }
  };

  const Icon = state === "shown" ? Check : BellRing;
  return (
    <div className={cn("flex flex-col gap-3 rounded-md border border-line p-4 sm:flex-row sm:items-center", className)}>
      <div className="flex min-w-0 flex-1 gap-3">
        <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-olive-600" strokeWidth={1.5} />
        <div>
          <p className="text-base font-medium text-ink">Pass in your notifications</p>
          <p className="mt-0.5 text-sm text-ink-2" role="status">{TEXT[state]}</p>
        </div>
      </div>
      {(state === "ready" || state === "shown") && (
        <Button variant="secondary" size="sm" onClick={show} loading={pending} className="self-start sm:self-auto">
          {state === "shown" ? "Show again" : "Turn on"}
        </Button>
      )}
    </div>
  );
}
