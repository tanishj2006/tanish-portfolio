"use client";
// src/components/ui/ContextMenu.tsx — the site's own right-click menu
//
// Mouse users only. The browser's own menu is kept wherever it is the useful
// one: on links and images (open in new tab, save), in text fields, and when
// text is selected (copy). Esc, a click elsewhere, scrolling or resizing
// closes it. Arrow keys move through the items.

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Code2, Command, Copy, Link2, SunMoon, Volume2, type LucideIcon } from "lucide-react";
import { sound } from "@/lib/sound";
import { useSmoothScroll } from "@/components/providers/SmoothScroll";
import { SITE_SOURCE, copyEmail, copyLink, openPalette, switchTheme } from "@/lib/ui";
import { useIsMac } from "@/hooks/useIsMac";

type Entry = { label: string; icon: LucideIcon; kbd?: string; run: () => void };

export default function ContextMenu() {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const mac = useIsMac();
  const menu = useRef<HTMLDivElement>(null);
  const { scrollTo } = useSmoothScroll();

  useEffect(() => {
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    const onMenu = (e: MouseEvent) => {
      if (!fine.matches) return;
      const t = e.target as HTMLElement;
      if (t.closest("a, img, input, textarea, select, [contenteditable='true'], video")) return;
      if ((window.getSelection()?.toString() ?? "").trim()) return;
      e.preventDefault();
      setAt({ x: e.clientX, y: e.clientY });
    };
    const shut = () => setAt(null);
    window.addEventListener("contextmenu", onMenu);
    window.addEventListener("scroll", shut, { passive: true });
    window.addEventListener("resize", shut);
    window.addEventListener("blur", shut);
    return () => {
      window.removeEventListener("contextmenu", onMenu);
      window.removeEventListener("scroll", shut);
      window.removeEventListener("resize", shut);
      window.removeEventListener("blur", shut);
    };
  }, []);

  // Place inside the viewport, focus the first item, close on outside press.
  useEffect(() => {
    const el = menu.current;
    if (!at || !el) return;
    const r = el.getBoundingClientRect();
    el.style.left = `${Math.min(at.x, window.innerWidth - r.width - 8)}px`;
    el.style.top = `${Math.min(at.y, window.innerHeight - r.height - 8)}px`;
    el.querySelector<HTMLButtonElement>("button")?.focus();
    const onDown = (e: PointerEvent) => {
      if (!el.contains(e.target as Node)) setAt(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [at]);

  if (!at) return null;

  const entries: Entry[] = [
    { label: "Jump anywhere", icon: Command, kbd: mac ? "⌘K" : "Ctrl K", run: openPalette },
    { label: "Copy my email", icon: Copy, run: () => void copyEmail() },
    { label: "Copy link to this page", icon: Link2, run: () => void copyLink() },
    { label: "Switch Day / Night", icon: SunMoon, run: switchTheme },
    { label: "Sound on / off", icon: Volume2, run: () => sound.toggle() },
    { label: "View this site's code", icon: Code2, run: () => window.open(SITE_SOURCE, "_blank", "noopener") },
    { label: "Back to top", icon: ArrowUp, run: () => scrollTo(0) },
  ];

  const onKeyDown = (e: React.KeyboardEvent) => {
    const items = [...(menu.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "Escape") {
      e.preventDefault();
      setAt(null);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      items[(i + 1) % items.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      items[(i - 1 + items.length) % items.length]?.focus();
    }
  };

  return (
    <div
      ref={menu}
      role="menu"
      aria-label="Site menu"
      className="ctx-menu"
      style={{ left: at.x, top: at.y }}
      onKeyDown={onKeyDown}
    >
      <div className="flex items-center gap-2 px-3 pt-2 pb-1.5 font-display text-[0.95rem] font-extrabold">
        tanish<span className="text-signal">.</span>dev
      </div>
      {entries.map((m, i) => {
        const Icon = m.icon;
        return (
          <button
            key={m.label}
            type="button"
            role="menuitem"
            tabIndex={i === 0 ? 0 : -1}
            onClick={() => {
              setAt(null);
              m.run();
            }}
            className="ctx-item"
          >
            <Icon className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span className="flex-1 text-left">{m.label}</span>
            {m.kbd && <kbd className="palette-kbd">{m.kbd}</kbd>}
          </button>
        );
      })}
    </div>
  );
}
