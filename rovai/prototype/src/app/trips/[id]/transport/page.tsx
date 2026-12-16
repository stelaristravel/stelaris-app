import type { Metadata } from "next";
import { TRTransport } from "@/screens/TRTransport/TRTransport";

export const metadata: Metadata = { title: "Transport" };

// TR · Transport — PROTOTYPE_SPEC §7-E
export default function Page() {
  return <TRTransport />;
}
