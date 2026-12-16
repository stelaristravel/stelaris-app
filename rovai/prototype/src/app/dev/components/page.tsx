import type { Metadata } from "next";
import { DevComponents } from "@/screens/DEV/DevComponents";

export const metadata: Metadata = { title: "Components (dev)" };

// Component gallery: every BRAND §8 component in its states.
export default function Page() {
  return <DevComponents />;
}
