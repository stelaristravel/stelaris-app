"use client";
// Shared motion for the "premium" layer (BRAND §11): one spring for anything that slides between
// positions (tab underline, segmented pill, nav highlight), no bounce, settles in ~340ms.
import { useReducedMotion, type Transition } from "motion/react";

export const SLIDE: Transition = { type: "spring", duration: 0.34, bounce: 0 };

/** SLIDE, or an instant jump when the person prefers reduced motion. */
export function useSlide(): Transition {
  return useReducedMotion() ? { duration: 0 } : SLIDE;
}
