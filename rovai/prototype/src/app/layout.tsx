import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Fraunces, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import "@/styles/globals.css";
import { Providers } from "./providers";
import { AppShell } from "@/components/shell/AppShell";
import { BootSkeleton } from "@/components/shell/BootSkeleton";

// Fonts per BRAND §5, self-hosted by next/font and mapped to the brand tokens in globals.css.
const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["opsz", "SOFT", "WONK"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
});
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Rovai", template: "%s · Rovai" },
  description: "Your journey, perfectly mapped.",
  robots: { index: false, follow: false }, // clickable prototype, not for search engines
};

export const viewport: Viewport = {
  themeColor: "#F6F4EE",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: instrumentation-client.ts may set data-brand before React hydrates.
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning className={`${fraunces.variable} ${instrument.variable} ${jetbrains.variable}`}>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-toast focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:shadow-overlay">
          Skip to content
        </a>
        {/* Everything below reads the URL and the browser's saved demo, so it renders on the client. */}
        <Suspense fallback={<BootSkeleton />}>
          <Providers>
            <AppShell>{children}</AppShell>
          </Providers>
        </Suspense>
      </body>
    </html>
  );
}
