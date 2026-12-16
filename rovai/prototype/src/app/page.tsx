import type { Metadata } from "next";
import { H1Home } from "@/screens/H1Home/H1Home";

// The root segment sits outside the layout's "%s · Rovai" template, so it spells the title out.
export const metadata: Metadata = { title: { absolute: "Home · Rovai" } };

// H1 · Home — PROTOTYPE_SPEC §7-B
export default function Page() {
  return <H1Home />;
}
