import type { Metadata } from "next";
import { WL3ReviewDocument } from "@/screens/WL3ReviewDocument/WL3ReviewDocument";

export const metadata: Metadata = { title: "Review document" };

// WL3 · Review detected info — PROTOTYPE_SPEC §7-I
export default function Page() {
  return <WL3ReviewDocument />;
}
