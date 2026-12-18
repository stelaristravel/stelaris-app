"use client";
// Text reveal for every title, subtitle and paragraph in the app (user request, Dec 14 2026; it goes past the
// landing's "titles only" rule). It works on the DOM inside <main>, so screens need no changes:
// - when a screen opens (or its URL changes), the text already on screen comes into focus, staggered 40ms;
// - text below the fold waits and reveals as it scrolls into view;
// - text that appears later because of an interaction (an error, a new message, a toggled panel) shows at once.
// Only data-* attributes are touched (React leaves them alone); the animation is CSS (globals.css [data-tx-auto]).
// Skipped: the TextReveal components (they have their own words animation), controls, dialogs, live regions,
// anything under [data-no-reveal] (swipe cards, chat threads) and anything that already animates.
import { useEffect, type RefObject } from "react";

// Block-level text: headings, paragraphs, definition lists, and the span.block titles/subtitles of rows and cards.
const CANDIDATES = "h1, h2, h3, h4, p, dt, dd, span.block";
const SKIP = "button, label, legend, nav, dialog, [role='dialog'], [role='alert'], [role='status'], [aria-live], [data-no-reveal], .swap-in, .tx-block, [data-tx]:not([data-tx-auto])";
const ARM_MS = 2000; // after a screen or URL change, text found in view during this window plays
const STEP_MAX = 6; // 40ms steps, so a whole screen settles within ~240ms of delay

/** `screen` (the pathname) re-runs it on every page change, so each new screen plays from the top. */
export function useAutoReveal(ref: RefObject<HTMLElement | null>, enabled: boolean, screen: string) {
  useEffect(() => {
    const root = ref.current;
    if (!root || !enabled || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let armedAt = performance.now();
    let lastUrl = location.href;
    let batch = 0; // stagger index for elements that start in the same frame
    let batchFrame = 0;
    const nextStep = () => {
      if (!batchFrame) {
        batchFrame = requestAnimationFrame(() => {
          batch = 0;
          batchFrame = 0;
        });
      }
      return Math.min(batch++, STEP_MAX);
    };
    const play = (el: HTMLElement) => {
      el.dataset.txI = String(nextStep());
      el.dataset.tx = "play";
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          io.unobserve(entry.target);
          play(entry.target as HTMLElement);
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.05 },
    );

    const consider = (el: HTMLElement) => {
      if (el.dataset.txAuto !== undefined) return;
      if (el.closest(SKIP) || el.querySelector(".tx-word")) return;
      // Nested candidates (a span.block inside a revealed <p>) move with their parent.
      if (el.parentElement?.closest("[data-tx-auto]")) return;
      if (!el.textContent?.trim()) return;
      if (getComputedStyle(el).animationName !== "none") return;
      el.dataset.txAuto = "";
      const rect = el.getBoundingClientRect();
      const laidOut = rect.height > 0;
      const inView = laidOut && rect.top < window.innerHeight * 0.94 && rect.bottom > 0;
      if (inView) {
        // On screen now: play if the screen just opened, otherwise it came from an interaction: show it as is.
        if (performance.now() - armedAt < ARM_MS) play(el);
        return;
      }
      // Below the fold, or on a page that is still hidden: wait for it to come into view.
      el.dataset.tx = "ready";
      io.observe(el);
    };
    const scan = (node: ParentNode) => {
      if (node instanceof HTMLElement && node.matches(CANDIDATES)) consider(node);
      node.querySelectorAll<HTMLElement>(CANDIDATES).forEach(consider);
    };

    scan(root);
    const mo = new MutationObserver((records) => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        armedAt = performance.now();
      }
      for (const r of records) r.addedNodes.forEach((n) => n.nodeType === 1 && scan(n as HTMLElement));
    });
    mo.observe(root, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      io.disconnect();
      cancelAnimationFrame(batchFrame);
      // Leave every text readable and unmarked, so the next run starts clean.
      root.querySelectorAll<HTMLElement>("[data-tx-auto]").forEach((el) => {
        delete el.dataset.txAuto;
        delete el.dataset.tx;
        delete el.dataset.txI;
      });
    };
  }, [ref, enabled, screen]);
}
