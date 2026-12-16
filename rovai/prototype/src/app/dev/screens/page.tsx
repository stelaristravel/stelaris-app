import type { Metadata } from "next";
import { DevScreens } from "@/screens/DEV/DevScreens";

export const metadata: Metadata = { title: "Screens (dev)" };

// Screen index for the Tuesday review (PROTOTYPE_SPEC §5, §10)
export default function Page() {
  return <DevScreens />;
}
