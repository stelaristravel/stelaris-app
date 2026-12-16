import type { Metadata } from "next";
import { P2Checkout } from "@/screens/P2Checkout/P2Checkout";

export const metadata: Metadata = { title: "Checkout" };

// P2 · Checkout (demo) — PROTOTYPE_SPEC §7-F
export default function Page() {
  return <P2Checkout />;
}
