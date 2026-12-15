// src/lib/ui.ts — small site-wide UI actions shared by the ⌘K palette, the
// right-click menu and the footer. Window events keep the pieces decoupled:
// nothing needs a context provider, and they work on every route.

import { outro } from "@/lib/content";

export const SITE_SOURCE = "https://github.com/tanishj2006/tanish-portfolio";

export function openPalette() {
  window.dispatchEvent(new Event("tj:palette"));
}

export function toast(message: string) {
  window.dispatchEvent(new CustomEvent("tj:toast", { detail: message }));
}

/** Uses the nav's switch, so the circular reveal plays from it. */
export function switchTheme() {
  document.querySelector<HTMLButtonElement>("[data-theme-toggle]")?.click();
}

export async function copyText(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    toast("Couldn't copy. Select it by hand instead.");
  }
}

export const copyEmail = () => copyText(outro.email, "Email copied");
export const copyLink = () => copyText(window.location.href, "Link copied");

export function isMac() {
  return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
}
