import type { Metadata } from "next";
import { M3Messages } from "@/screens/M3Messages/M3Messages";

export const metadata: Metadata = { title: "Messages" };

// M3 · Messages — PROTOTYPE_SPEC §7-G
export default function Page() {
  return <M3Messages />;
}
