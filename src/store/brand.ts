"use client";
// Which brand the prototype wears (Profile → Preferences → App brand). Rovai is the default and the real brand;
// Stelaris is a preview: same flow and layout, its own name, logo and navy palette (styles/brand-tokens.css).
// Persisted on its own key so "Reset data" and the demo scenarios never change it.
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { BRAND_KEY, BRANDS, type BrandId } from "@/lib/brand";

export { BRANDS, type BrandId };

export const useBrand = create<{ brand: BrandId }>()(
  persist(() => ({ brand: "rovai" as BrandId }), {
    name: BRAND_KEY,
    storage: createJSONStorage(() => localStorage),
    skipHydration: true, // rehydrated in Providers with the rest, so server and first client render match
  }),
);

export function setBrand(brand: BrandId) {
  useBrand.setState({ brand });
}

/** Applies the brand to <html> (palette) and to the tab title. */
export function applyBrand(brand: BrandId) {
  const root = document.documentElement;
  if (brand === "rovai") root.removeAttribute("data-brand");
  else root.setAttribute("data-brand", brand);
}

/** The current brand name, for copy. */
export function useBrandName() {
  return BRANDS[useBrand((s) => s.brand)].name;
}

/** Swaps "Rovai" for the current brand name in copy that lives in data (mocks, plans, messages). */
export function useBranded() {
  const name = useBrandName();
  return (text: string) => (name === "Rovai" ? text : text.replace(/Rovai/g, name));
}
