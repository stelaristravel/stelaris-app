import type { Metadata } from "next";
import { WL4Document } from "@/screens/WL4Document/WL4Document";

export const metadata: Metadata = { title: "Document" };

// WL4 · Document detail — PROTOTYPE_SPEC §7-I
export default function Page() {
  return <WL4Document />;
}
