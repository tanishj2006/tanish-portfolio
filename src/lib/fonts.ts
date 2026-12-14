// src/lib/fonts.ts
//
// v3 type pairing, self-hosted by next/font (zero runtime requests, automatic
// size-adjusted fallbacks, no CLS).
//
//   Bricolage Grotesque — display. Warm, slightly quirky grotesque with real
//                         weight at 800; carries the giant name and headlines.
//   Inter               — body. Neutral and highly legible at small sizes.
//   JetBrains Mono      — labels, indices, clock, metadata.
//
// All three load as variable fonts: one file per family, any weight free.

import { Bricolage_Grotesque, Inter, JetBrains_Mono } from "next/font/google";

export const fontDisplay = Bricolage_Grotesque({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display-src",
  // No `weight` key on purpose: omitting it makes next/font pull the variable
  // font file (400–800 on one axis). Listing weights would fetch static cuts.
  adjustFontFallback: true,
});

export const fontSans = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans-src",
  adjustFontFallback: true,
});

export const fontMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mono-src",
  adjustFontFallback: true,
});

/** Spread onto <html> so every --font-* custom property is in scope globally. */
export const fontVariables = [
  fontDisplay.variable,
  fontSans.variable,
  fontMono.variable,
].join(" ");

// Why the `-src` suffix: next/font writes the raw family name into whatever
// variable you name here. globals.css then composes it into the real token:
//
//   next/font  ->  --font-display-src: "Bricolage Grotesque", "Bricolage Grotesque Fallback";
//   @theme     ->  --font-display: var(--font-display-src), "Arial Narrow", …;
//
// Pointing next/font straight at --font-display would overwrite the @theme
// token and silently drop the explicit fallback stack.
