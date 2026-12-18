import type { Metadata } from "next";
import { G1Running } from "@/screens/G1Running/G1Running";

export const metadata: Metadata = { title: "Building your itinerary" };

// G1 · Running — PROTOTYPE_SPEC §7-D
export default function Page() {
  return <G1Running />;
}
