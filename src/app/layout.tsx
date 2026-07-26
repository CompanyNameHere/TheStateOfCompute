import type { Metadata } from "next";
import Script from "next/script";
import { Source_Serif_4, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const serif = Source_Serif_4({
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
  variable: "--font-serif",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mono-face",
  fallback: ["ui-monospace", "SF Mono", "Menlo", "monospace"],
});

export const metadata: Metadata = {
  title: {
    default: "The State of Compute",
    template: "%s — The State of Compute",
  },
  description: "Written by humans. Technology, culture, philosophy, and adjacent.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://thestateofcompute.com"),
  openGraph: {
    siteName: "The State of Compute",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
};

const gcSite = process.env.GOATCOUNTER_SITE;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${serif.variable} ${mono.variable}`}
    >
      <head>
        {/* Blocking script: set dark class before React hydrates to prevent FOUC.
            External src (not inline) so React treats it as a hoistable resource
            and doesn't warn about script tags during client render. */}
        <Script src="/theme-init.js" strategy="beforeInteractive" />
      </head>
      <body>
        {children}
        {gcSite && (
          <Script
            id="goatcounter"
            data-goatcounter={`https://${gcSite}.goatcounter.com/count`}
            strategy="afterInteractive"
            src="//gc.zgo.at/count.js"
          />
        )}
      </body>
    </html>
  );
}
