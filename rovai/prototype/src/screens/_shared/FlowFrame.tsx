"use client";
// Frame for the after-itinerary steps (HT → TR → RV, PROTOTYPE_SPEC §7-E): header with back, the
// dashed-route stepper, and the action bar (sticky at the bottom on mobile, inline on desktop).
import type { ReactNode } from "react";
import { Stepper } from "@/components/Layout";
import { InnerHeader } from "@/components/shell/Headers";

const STEPS = ["Itinerary", "Hotels", "Transport", "Review"];

export function FlowFrame({
  step,
  title,
  sub,
  back,
  children,
  bar,
}: {
  /** 1 = Hotels, 2 = Transport, 3 = Review */
  step: 1 | 2 | 3;
  title: string;
  sub?: ReactNode;
  back: string;
  children: ReactNode;
  bar?: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-0.75rem)] max-w-5xl flex-col lg:block lg:min-h-0">
      <InnerHeader title={title} sub={sub} back={back} />
      <Stepper steps={STEPS} current={step} className="mx-auto mb-8 w-full max-w-xl" />
      <div className="mb-8">{children}</div>
      {bar && (
        <div className="sticky bottom-0 z-sticky -mx-4 mt-auto border-t border-line bg-paper/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm lg:static lg:mx-0 lg:flex lg:justify-end lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
          {bar}
        </div>
      )}
    </div>
  );
}
