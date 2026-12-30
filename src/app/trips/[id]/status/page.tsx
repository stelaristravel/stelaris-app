import type { Metadata } from "next";
import { M1Status } from "@/screens/M1Status/M1Status";

export const metadata: Metadata = { title: "Trip status" };

// M1 · Request status — PROTOTYPE_SPEC §7-G
export default function Page() {
  return <M1Status />;
}
