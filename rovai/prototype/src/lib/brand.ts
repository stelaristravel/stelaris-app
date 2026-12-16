// Brand ids and names, shared by the server layout (boot script) and the client store (store/brand.ts).
export type BrandId = "rovai" | "stelaris";
export const BRANDS: Record<BrandId, { name: string; palette: string }> = {
  rovai: { name: "Rovai", palette: "Olive and paper" },
  stelaris: { name: "Stelaris", palette: "Matte navy and mist" },
};
export const BRAND_KEY = "rovai.brand"; // same key as the landing (APP_HANDOFF §3)
const LEGACY_KEY = "app-brand";

/** Moves an older saved choice to the current key and name: "app-brand" → "rovai.brand", "estelaris" → "stelaris". */
export function migrateBrand() {
  try {
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy && !localStorage.getItem(BRAND_KEY)) localStorage.setItem(BRAND_KEY, legacy);
    if (legacy) localStorage.removeItem(LEGACY_KEY);
    const raw = localStorage.getItem(BRAND_KEY);
    if (raw && raw.includes('"estelaris"')) localStorage.setItem(BRAND_KEY, raw.replace('"estelaris"', '"stelaris"'));
  } catch {
    // Storage blocked: nothing to migrate.
  }
}

/** Applies the saved brand to <html> before React hydrates (instrumentation-client.ts), so the palette is right from the first app frame. */
export function bootBrand() {
  migrateBrand();
  try {
    const saved = JSON.parse(localStorage.getItem(BRAND_KEY) ?? "null") as { state?: { brand?: BrandId } } | null;
    const brand = saved?.state?.brand;
    if (brand && brand !== "rovai" && brand in BRANDS) document.documentElement.setAttribute("data-brand", brand);
  } catch {
    // Private mode or bad JSON: stay on Rovai.
  }
}
