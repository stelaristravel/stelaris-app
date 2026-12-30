"use client";
import { ErrorState } from "@/components/Feedback";

// Generic error (PROTOTYPE_SPEC §7-L): "Something went wrong." [Try again]
export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <ErrorState body="We couldn't load this screen." onRetry={() => retry()} className="min-h-[60dvh] justify-center" />;
}
