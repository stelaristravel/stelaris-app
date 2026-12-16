import type { Metadata } from "next";
import { T2TripHub } from "@/screens/T2TripHub/T2TripHub";

export const metadata: Metadata = { title: "Trip" };

// T2 · Trip hub — PROTOTYPE_SPEC §7-H
export default function Page() {
  return <T2TripHub />;
}
