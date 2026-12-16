import type { Metadata } from "next";
import { P1Plans } from "@/screens/P1Plans/P1Plans";

export const metadata: Metadata = { title: "Plans" };

// P1 · Plans — PROTOTYPE_SPEC §7-F
export default function Page() {
  return <P1Plans />;
}
