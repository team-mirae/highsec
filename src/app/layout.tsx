import type { Metadata, Viewport } from "next";
import { Barlow, Chakra_Petch, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import { SiteNav } from "@/components/SiteNav";
import "./globals.css";

const chakra = Chakra_Petch({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-chakra" });
const barlow = Barlow({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-barlow" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" });

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "localhost:3000";
const description = "Free tools for EVE Online players by Inner Circle Excavations: in-game links and ship name art.";

export const metadata: Metadata = {
  metadataBase: new URL(host.startsWith("localhost") ? `http://${host}` : `https://${host}`),
  title: { default: "highsec: tools for EVE Online", template: "%s | highsec" },
  description,
  openGraph: {
    type: "website",
    siteName: "highsec",
    images: [{ url: "/brand/icx-logo-on-black-1024x720.jpg", width: 1024, height: 720, alt: "Inner Circle Excavations logo" }],
  },
  twitter: { card: "summary_large_image" },
  icons: {
    icon: [
      { url: "/brand/icx-mark.svg", type: "image/svg+xml" },
      { url: "/brand/icx-mark-128.png", type: "image/png", sizes: "128x128" },
    ],
    apple: "/brand/icx-mark-512.png",
  },
  // Stay out of search results until this project serves highsec.dev.
  robots: host === "highsec.dev" ? undefined : { index: false },
};

export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${chakra.variable} ${barlow.variable} ${jetbrains.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="nav">
          <div className="nav-in">
            <Link className="brand" href="/" aria-label="highsec home">
              {/* eslint-disable-next-line @next/next/no-img-element -- brand SVGs are served unmodified */}
              <img src="/brand/icx-mark.svg" width="48" height="26" alt="" />
              <span>highsec</span>
            </Link>
            <SiteNav />
          </div>
        </header>
        {children}
        <footer className="foot">
          <div className="wrap foot-in">
            {/* eslint-disable-next-line @next/next/no-img-element -- brand SVGs are served unmodified */}
            <img src="/brand/icx-mark.svg" width="64" height="35" alt="ICX" />
            <div>
              <p>© 2027 Mirae Research. highsec is by Inner Circle Excavations.</p>
              <p>
                The code is open source under the{" "}
                <a href="https://github.com/team-mirae/highsec/blob/main/LICENSE">MIT License</a>. The Inner Circle
                Excavations name, logo and identity are not: see the{" "}
                <a href="https://github.com/team-mirae/icx#usage-policy">brand usage policy</a>.
              </p>
              <p>
                EVE Online and all related names and marks are the property of Fenris Creations (formerly CCP Games).
                Inner Circle Excavations is a player organisation and is not affiliated with or endorsed by Fenris
                Creations.
              </p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
