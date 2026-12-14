// src/lib/theme.ts
//
// Day/Night theme. The attribute lives on <html data-theme> so CSS alone
// decides colours, the toggle knob and grain; React never has to know the
// theme to render correct markup.
//
// Resolution order: the visitor's saved choice, then their system setting.
// (Browsers no longer expose "no preference", so a local-time fallback would
// never run; the system setting is the honest default.)

export type Theme = "night" | "day";

export const THEME_KEY = "theme";

export const THEME_COLOR: Record<Theme, string> = {
  night: "#0B0A0F",
  day: "#F2EDE4",
};

/**
 * Runs inline in <head> before first paint. Kept tiny and dependency-free;
 * wrapped in try/catch because localStorage throws in some privacy modes.
 */
export const INTRO_KEY = "tj-intro-seen";

/**
 * Runs inline in <head> before first paint. Kept tiny and dependency-free;
 * wrapped in try/catch because localStorage throws in some privacy modes.
 *
 * Also decides the signature intro: first visit, motion allowed ->
 * <html data-intro="play">, which is the only thing that makes the overlay
 * visible. Returning visitors never see it, not even for a frame.
 */
export const themeScript = `(function(){var d=document.documentElement;try{var s=localStorage.getItem("${THEME_KEY}"),t=s==="day"||s==="night"?s:(window.matchMedia("(prefers-color-scheme: light)").matches?"day":"night");d.dataset.theme=t;if(!localStorage.getItem("${INTRO_KEY}")&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches)d.dataset.intro="play";}catch(e){}})();`;

/** Applies a theme to the document and the browser chrome colour. */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((m) => m.setAttribute("content", THEME_COLOR[theme]));
}

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "day" ? "day" : "night";
}
