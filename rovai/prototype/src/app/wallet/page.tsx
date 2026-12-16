import type { Metadata } from "next";
import { WL1Wallet } from "@/screens/WL1Wallet/WL1Wallet";

export const metadata: Metadata = { title: "Wallet" };

// WL1 · Wallet — PROTOTYPE_SPEC §7-I
export default function Page() {
  return <WL1Wallet />;
}
