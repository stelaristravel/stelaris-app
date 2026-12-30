"use client";
import { useSearchParams } from "next/navigation";
import { Banner } from "@/components/Feedback";
import { useReviewState } from "@/screens/_shared/hooks";

/** Why an email link brought someone here (?link=, set by app/auth/confirm). */
export function LinkProblem({ hint }: { hint: string }) {
  const review = useReviewState();
  const problem = useSearchParams().get("link") ?? (review === "link-expired" ? "expired" : null);
  if (!problem) return null;
  return problem === "unavailable" ? (
    <Banner tone="danger" role="alert" className="mb-5">We couldn&rsquo;t check that link right now. Open it again in a few minutes.</Banner>
  ) : (
    <Banner tone="warning" role="alert" className="mb-5" title="That link expired or was already used.">{hint}</Banner>
  );
}
