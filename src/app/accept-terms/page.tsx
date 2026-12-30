import type { Metadata } from "next";
import { AcceptTerms } from "@/features/auth";

export const metadata: Metadata = { title: "Terms" };

// A7 · Accept terms
export default function Page() {
  return <AcceptTerms />;
}
