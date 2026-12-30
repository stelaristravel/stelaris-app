import type { Metadata } from "next";
import { WL2AddDocument } from "@/screens/WL2AddDocument/WL2AddDocument";

export const metadata: Metadata = { title: "Add document" };

// WL2 · Add document — PROTOTYPE_SPEC §7-I
export default function Page() {
  return <WL2AddDocument />;
}
