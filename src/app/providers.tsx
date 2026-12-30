"use client";
// Loads the persisted demo db after mount (no hydration mismatch, SPEC §2), seeds a first visit,
// (the shell keeps pages hidden behind a skeleton until then),
// reads ?demo=off and mounts the toaster (BRAND §8: ink, white text, bottom-center, 4s).
import { useEffect, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Toaster } from "sonner";
import { TriangleAlert } from "lucide-react";
import { ConfirmCheck } from "@/components/ConfirmCheck";
import { useDb } from "@/store/db";
import { useDemo, useUi } from "@/store/demo";
import { applyBrand, BRANDS, useBrand } from "@/store/brand";
import { ensureSeeded } from "@/store/actions";

export function Providers({ children }: { children: ReactNode }) {
  const params = useSearchParams();
  const demoParam = params.get("demo");

  useEffect(() => {
    let alive = true;
    Promise.all([useDb.persist.rehydrate(), useDemo.persist.rehydrate(), useBrand.persist.rehydrate()]).then(() => {
      if (!alive) return;
      ensureSeeded();
      const embedded = new URLSearchParams(window.location.search).get("demo") === "embed";
      useUi.setState({ hydrated: true, demoHidden: embedded || sessionStorage.getItem("rovai-demo-hidden") === "1" });
    });
    return () => {
      alive = false;
    };
  }, []);

  // A finger isn't a keyboard, but closing a sheet with the phone's back gesture counts as one for the browser, which
  // then draws a focus ring on whatever opened it. The ring stays off after a touch until a navigation key is used.
  useEffect(() => {
    const root = document.documentElement;
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === "mouse") delete root.dataset.input;
      else root.dataset.input = "touch";
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab" || e.key.startsWith("Arrow")) delete root.dataset.input;
    };
    window.addEventListener("pointerdown", onPointer, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("pointerdown", onPointer, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, []);

  // App brand (Preferences): palette on <html>, name in the tab title (the metadata template says "Rovai"),
  // and the browser chrome color follows the paper.
  const brand = useBrand((s) => s.brand);
  useEffect(() => {
    applyBrand(brand);
    const name = BRANDS[brand].name;
    const other = Object.values(BRANDS).map((b) => b.name).filter((n) => n !== name);
    const fixTitle = () => {
      const next = other.reduce((t, n) => t.replaceAll(n, name), document.title);
      if (next !== document.title) document.title = next;
    };
    fixTitle();
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute("content", getComputedStyle(document.documentElement).getPropertyValue("--color-paper").trim());
    const obs = new MutationObserver(fixTitle);
    obs.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => obs.disconnect();
  }, [brand]);

  // ?demo=off hides the Demo panel for this tab; ?demo=on brings it back.
  // ?demo=embed hides it without remembering (previews inside /dev/screens).
  useEffect(() => {
    if (demoParam === "embed") useUi.setState({ demoHidden: true });
    if (demoParam === "off") sessionStorage.setItem("rovai-demo-hidden", "1");
    if (demoParam === "on") sessionStorage.removeItem("rovai-demo-hidden");
    if (demoParam === "off" || demoParam === "on") useUi.setState({ demoHidden: demoParam === "off" });
  }, [demoParam]);

  return (
    <>
      {children}
      <Toaster
        position="bottom-center"
        duration={4000}
        mobileOffset={{ bottom: 96 }}
        // Success toasts open with the confirmation check; errors with the warning triangle (BRAND §11: confirm, don't celebrate).
        icons={{
          success: <ConfirmCheck />,
          error: <TriangleAlert aria-hidden className="size-5 text-warning-bg" strokeWidth={2} />,
        }}
        toastOptions={{
          unstyled: true,
          classNames: {
            toast:
              "flex w-full items-center gap-3 rounded-md bg-ink px-4 py-3 text-sm text-white shadow-overlay sm:w-[356px]",
            icon: "flex shrink-0 items-center",
            title: "flex-1 font-medium",
            description: "text-white/75",
            actionButton: "rounded-sm px-2 py-1 font-semibold text-olive-200 hover:bg-white/10",
            cancelButton: "rounded-sm px-2 py-1 text-white/70 hover:bg-white/10",
          },
        }}
      />
    </>
  );
}
