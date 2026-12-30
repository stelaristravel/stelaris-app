import type { Metadata } from "next";
import { N1Notifications } from "@/screens/N1Notifications/N1Notifications";

export const metadata: Metadata = { title: "Notifications" };

// N1 · Notifications — PROTOTYPE_SPEC §7-J
export default function Page() {
  return <N1Notifications />;
}
