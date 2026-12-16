import type { Metadata } from "next";
import { RVReview } from "@/screens/RVReview/RVReview";

export const metadata: Metadata = { title: "Review your trip" };

// RV · Review & save — PROTOTYPE_SPEC §7-E
export default function Page() {
  return <RVReview />;
}
