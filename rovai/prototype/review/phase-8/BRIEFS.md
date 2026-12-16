# Phase 8: Estelaris, an alternate brand in settings

Requested by the user on 2026-12-12: keep Rovai as it is and add a setting that switches the name and the look to **Estelaris**. Estelaris uses matte navy, keeps the card shadows and the paper texture, and leaves the flow untouched.

## How it works

- **Store and default:** `store/brand.ts` holds the brand in a zustand store, persisted on its own key (`app-brand`). "Reset data" and the demo scenarios never touch it. Rovai is the default.
- **Early apply:** `instrumentation-client.ts` puts `data-brand` on `<html>` before React hydrates, so the palette is right from the first app frame. The palette comes from `brand/tokens.css`, under `:root[data-brand="estelaris"]`.
- **Live switch:** `Providers` applies changes live. It sets the attribute, rewrites the tab title (the metadata template says "Rovai") and updates the theme-color meta tag.
- **Logo:** `BrandMark`, `BrandWordmark` and `BrandLockup` (renamed from Rovai*) draw the Estelaris mark when it is on. The Rovai files are untouched.
- **Names:**
  - Copy written in screens uses `useBrandName()`.
  - Copy that lives in data uses `useBranded()` at render: advisor and agent roles, plan features, notifications, messages, document issuer, legal and FAQ.
  - Stored data is never rewritten, so switching back is instant.
- **Settings:** Profile → Preferences → App brand has two radio cards. Each card shows its brand's mark, name, palette and swatches; the swatch tokens are fixed, so they show correctly whichever brand is on. Choosing one shows a success toast.

## Verified

- In Estelaris:
  - Home, Preferences, Sign in (the lockup), M2, Wallet and Trips show navy, the mist paper, champagne chips, the shadows and a navy grain.
  - The tab title reads "· Estelaris".
  - These pages show no "Rovai" on screen: /agent, the messages screen, the plans screen, help, sign-in and M2.
- Switching back restores Rovai: olive, the title and the logo.
- No overflow at 1280px.
- No new console errors after the server restart. An inline `<script>` in `<head>` had triggered a React dev warning, so the boot code moved to instrumentation-client.
- `tsc`, `eslint`, `npm run build` and the impeccable detector are clean.

## Open

- The Estelaris logo is a placeholder drawn in code. It needs a real mark (Paz).
- The landing page stays Rovai only.
- The memberService method `sendToRovai` and the internal value `addedBy: "rovai"` keep their names. They are code, not copy.

**Approved by the user on 2026-12-12.**
