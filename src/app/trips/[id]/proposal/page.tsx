import type { Metadata } from "next";
import { M2Proposal } from "@/screens/M2Proposal/M2Proposal";

export const metadata: Metadata = { title: "Proposal" };

// M2 · Proposal review — PROTOTYPE_SPEC §7-G
export default function Page() {
  return <M2Proposal />;
}
