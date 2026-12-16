import type { Metadata } from "next";
import { I1Itinerary } from "@/screens/I1Itinerary/I1Itinerary";

export const metadata: Metadata = { title: "Itinerary" };

// I1 · Itinerary — PROTOTYPE_SPEC §7-D
export default function Page() {
  return <I1Itinerary />;
}
