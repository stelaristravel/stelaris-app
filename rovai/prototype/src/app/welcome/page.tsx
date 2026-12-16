import type { Metadata } from "next";
import { A1Welcome } from "@/screens/A1Welcome/A1Welcome";

export const metadata: Metadata = { title: "Welcome" };

// A1 · Welcome — PROTOTYPE_SPEC §7-A
export default function Page() {
  return <A1Welcome />;
}
