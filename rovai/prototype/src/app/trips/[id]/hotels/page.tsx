import type { Metadata } from "next";
import { HTHotels } from "@/screens/HTHotels/HTHotels";

export const metadata: Metadata = { title: "Hotels" };

// HT · Hotels — PROTOTYPE_SPEC §7-E
export default function Page() {
  return <HTHotels />;
}
