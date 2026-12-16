// src/app/layout.tsx
import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";

import { fontVariables } from "@/lib/fonts";
import { IS_PRODUCTION, SITE, SITE_URL } from "@/lib/site";
import { serializeGraph } from "@/lib/schema";
import SmoothScroll from "@/components/providers/SmoothScroll";
import Grain from "@/components/layout/Grain";
import SkipLink from "@/components/layout/SkipLink";
import CursorRing from "@/components/ui/CursorRing";
import PageCurtain from "@/components/layout/PageCurtain";
import CommandPalette from "@/components/ui/CommandPalette";
import ContextMenu from "@/components/ui/ContextMenu";
import Toast from "@/components/ui/Toast";
import SoundBridge from "@/components/ui/SoundBridge";
import { THEME_COLOR, themeScript } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  // Makes every relative URL below (canonical, OG image, sitemap) resolve
  // against the right origin instead of silently emitting a relative path
  // that crawlers cannot follow.
  metadataBase: new URL(SITE_URL),

  title: {
    default: SITE.title,
    template: "%s | Tanish Jain",
  },
  description: SITE.description,

  authors: [{ name: SITE.name, url: SITE_URL }],
  creator: SITE.name,
  publisher: SITE.name,

  alternates: { canonical: "/" },

  // Search Console ownership. Left to an env var rather than hard-coded: the
  // token is tied to one Search Console property, so committing it means a
  // fork or a second property silently verifies against the wrong account.
  // When NEXT_PUBLIC_GSC_TOKEN is unset Next omits the tag entirely rather
  // than emitting an empty one.
  verification: { google: process.env.NEXT_PUBLIC_GSC_TOKEN },

  // Preview deployments must not be indexed: each branch gets a public URL,
  // and indexing them competes with production for identical content.
  robots: IS_PRODUCTION
    ? {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-video-preview": -1,
          "max-image-preview": "large",
          "max-snippet": -1,
        },
      }
    : { index: false, follow: false },

  openGraph: {
    type: "website",
    locale: SITE.locale,
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
    url: SITE_URL,
    // The image itself is declared by app/opengraph-image.tsx; Next wires it
    // in automatically, including dimensions and the absolute URL.
  },

  twitter: {
    card: "summary_large_image",
    title: SITE.title,
    description: SITE.description,
    creator: "@tanishj52",
  },

  category: "technology",
  formatDetection: { telephone: false, address: false, email: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // One entry per system scheme; ThemeToggle rewrites both when the visitor
  // picks a theme by hand.
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: THEME_COLOR.night },
    { media: "(prefers-color-scheme: light)", color: THEME_COLOR.day },
  ],
  colorScheme: "dark light",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="night"
      className={fontVariables}
      suppressHydrationWarning
    >
      <head>
        {/* Sets data-theme (and arms the S9 intro) before first paint. A raw
            inline script on purpose: next/script's beforeInteractive queues
            it in self.__next_s and runs it after the first paint, which
            flashed the hero before the intro and the wrong theme for Day
            visitors. Server-rendered only; the client hydrates it as is. */}
        <script id="theme-init" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Rendered with dangerouslySetInnerHTML rather than as a child
            expression: React escapes text children, which would corrupt the
            JSON. The payload is angle-bracket escaped in serializeGraph().
            Server-rendered and never touched on the client, so it cannot
            produce a hydration mismatch. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeGraph() }}
        />
      </head>
      <body className="bg-void text-chalk font-sans antialiased">
        <SkipLink />
        <SmoothScroll>
          <div id="main">{children}</div>
          <CommandPalette />
          <ContextMenu />
        </SmoothScroll>
        <Toast />
        <SoundBridge />
        <Grain />
        <CursorRing />
        <PageCurtain />
        {/* Only on Vercel: elsewhere its script 404s and logs a console error. */}
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  );
}
