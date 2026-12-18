import type { Metadata } from "next";
import { W1Destination } from "@/screens/W1Destination/W1Destination";

export const metadata: Metadata = { title: "New trip: destination" };

// W1 · Destination — PROTOTYPE_SPEC §7-C
export default function Page() {
  return <W1Destination />;
}
