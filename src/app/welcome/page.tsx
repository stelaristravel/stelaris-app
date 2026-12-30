import type { Metadata } from "next";
import { Welcome } from "@/features/auth";

export const metadata: Metadata = { title: "Welcome" };

// A1 · Welcome — PROTOTYPE_SPEC §7-A
export default function Page() {
  return <Welcome />;
}
