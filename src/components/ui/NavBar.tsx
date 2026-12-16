"use client";
// src/components/ui/NavBar.tsx — v3 masthead
//
// Wordmark left, index centre, live clock + Day/Night switch right. Flat
// --color-void with one hairline rule; it reads the same at every scroll
// position.
//
// Anchor navigation is handled globally by <SmoothScroll>, which intercepts
// same-page hash links and routes them through Lenis while honouring each
// target's scroll-margin-top. So these are plain <a href="#…"> elements.
//
// LAB and ABOUT point at How I work (S2) and Stack for now, until the
// v3 Lab (S4) and About (S5) sections replace them; only the hrefs change then.

import { useEffect, useId, useRef, useState } from "react";
import { useSmoothScroll } from "@/components/providers/SmoothScroll";
import { useActiveSection } from "@/hooks/useActiveSection";
import LocalTime from "@/components/ui/LocalTime";
import ThemeToggle from "@/components/ui/ThemeToggle";
import SoundToggle from "@/components/ui/SoundToggle";
import { Search } from "lucide-react";
import { openPalette } from "@/lib/ui";
import { useIsMac } from "@/hooks/useIsMac";

const INDEX = [
  { n: "01", label: "WORK", href: "#work" },
  { n: "02", label: "LAB", href: "#lab" },
  { n: "03", label: "ABOUT", href: "#about" },
  { n: "04", label: "CONTACT", href: "#contact" },
];

// Hoisted to module scope so the array identity is stable; inline, it would be
// a fresh array every render and re-run the observer effect each time.
const SECTION_IDS = INDEX.map((i) => i.href.slice(1));

/** On inner pages pass `base="/"` so the links go back to the home sections,
 *  and `current` to mark the section the page belongs to (e.g. "work"). */
export default function NavBar({ base = "", current }: { base?: string; current?: string } = {}) {
  const [open, setOpen] = useState(false);
  const { stop, start } = useSmoothScroll();
  const panelId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const mac = useIsMac();
  const tracked = useActiveSection(SECTION_IDS);
  const active = current ?? tracked;

  // Lock scrolling behind the overlay via Lenis rather than `overflow: hidden`
  // on <body>: toggling body overflow changes the scrollbar gutter and shifts
  // layout. Lenis just stops advancing.
  useEffect(() => {
    if (!open) return;

    stop();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      start();
    };
  }, [open, stop, start]);

  return (
    <header className="site-nav fixed inset-x-0 top-0 z-50 bg-void rule-b">
      <nav
        aria-label="Primary"
        className="flex h-[var(--nav-h)] items-center justify-between gutter"
      >
        <a
          href={base ? "/" : "#hero"}
          aria-label="Tanish Jain, home"
          className="font-display text-[1.375rem] leading-none font-extrabold tracking-[-0.03em] text-chalk lowercase"
        >
          tanish<span className="text-signal">.</span>dev
        </a>

        {/* Desktop index */}
        <ul className="hidden items-center gap-8 md:flex">
          {INDEX.map((item) => {
            const isActive = active === item.href.slice(1);
            return (
              <li key={item.href}>
                <a
                  href={`${base}${item.href}`}
                  aria-current={isActive ? "true" : undefined}
                  // Colour only, so the active state cannot shift the bar.
                  className={`eyebrow transition-colors duration-[--duration-swift] ease-swift hover:text-signal ${
                    isActive ? "text-signal" : "text-slate"
                  }`}
                >
                  {item.label}
                </a>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-5">
          {/* Opens the ⌘K menu, and shows that it exists. Tablet and up;
              phones have MENU. */}
          <button
            type="button"
            onClick={openPalette}
            aria-label="Search the site"
            aria-keyshortcuts={mac ? "Meta+K" : "Control+K"}
            className="nav-search group hidden md:inline-flex"
          >
            <Search className="size-3.5" strokeWidth={2} aria-hidden="true" />
            <span className="hidden xl:inline">Search</span>
            <kbd className="palette-kbd">{mac ? "⌘K" : "Ctrl K"}</kbd>
          </button>
          <span className="hidden lg:inline">
            <LocalTime timeZone="Asia/Kolkata" label="IST" />
          </span>
          <span className="flex items-center gap-2">
            <SoundToggle />
            <ThemeToggle />
          </span>
          {/* Mobile toggle — a word, not a hamburger. Fixed width so the
              MENU/CLOSE swap cannot nudge the bar. */}
          <button
            ref={toggleRef}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls={panelId}
            className="eyebrow w-[4.5ch] text-right text-chalk md:hidden"
          >
            {open ? "CLOSE" : "MENU"}
          </button>
        </div>
      </nav>

      {/* Mobile overlay.
          Always mounted and toggled with visibility/opacity rather than
          conditionally rendered: the markup is identical on server and client,
          so there is no hydration mismatch, and because it is `fixed` it is
          out of flow and cannot shift the page either way. */}
      <div
        id={panelId}
        inert={!open || undefined}
        className={`fixed inset-x-0 top-[var(--nav-h)] bottom-0 bg-void transition-opacity duration-[--duration-swift] ease-swift md:hidden ${
          open ? "opacity-100" : "pointer-events-none invisible opacity-0"
        }`}
      >
        <ul className="flex flex-col">
          {INDEX.map((item) => {
            const isActive = active === item.href.slice(1);
            return (
              <li key={item.href}>
                <a
                  href={`${base}${item.href}`}
                  onClick={() => setOpen(false)}
                  aria-current={isActive ? "true" : undefined}
                  className="flex items-baseline gap-4 rule-b gutter py-5"
                >
                  <span
                    className={`numeric text-label-sm tracking-eyebrow-wide ${
                      isActive ? "text-signal" : "text-ash"
                    }`}
                  >
                    {item.n}
                  </span>
                  <span className="font-display text-title tracking-editorial uppercase">
                    {item.label}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </header>
  );
}
