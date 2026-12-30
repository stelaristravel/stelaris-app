import type { Metadata } from "next";
import { BRAND_NAME } from "@/lib/brand";
import { H1Home } from "@/screens/H1Home/H1Home";

// The root segment sits outside the layout's template, so it spells the title out.
export const metadata: Metadata = { title: { absolute: `Home · ${BRAND_NAME}` } };

// H1 · Home — PROTOTYPE_SPEC §7-B
export default function Page() {
  return <H1Home />;
}
