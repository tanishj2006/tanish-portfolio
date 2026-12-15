"use client";
// src/components/ui/ThemeToggle.tsx — Day/Night pill switch
//
// The knob position and the moon/sun icon are driven by CSS from
// <html data-theme>, not by React state, so the server-rendered markup is
// right for both themes before hydration. The attribute is read through
// useSyncExternalStore only to keep aria-checked in sync.
//
// Switching runs inside a View Transition: a circle grows out of the toggle
// and reveals the new theme. Browsers without the API, and visitors who ask
// for reduced motion, get an instant switch.

import { useRef, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { THEME_KEY, applyTheme, currentTheme, type Theme } from "@/lib/theme";

/** Re-render when <html data-theme> changes; follow the system setting live
 *  until the visitor has picked a side. */
function subscribe(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  const mq = window.matchMedia("(prefers-color-scheme: light)");
  const onSystem = (e: MediaQueryListEvent) => {
    try {
      if (localStorage.getItem(THEME_KEY)) return;
    } catch {}
    applyTheme(e.matches ? "day" : "night");
  };
  mq.addEventListener("change", onSystem);

  return () => {
    mo.disconnect();
    mq.removeEventListener("change", onSystem);
  };
}

export default function ThemeToggle() {
  const theme = useSyncExternalStore<Theme | null>(subscribe, currentTheme, () => null);
  const ref = useRef<HTMLButtonElement>(null);

  const toggle = () => {
    const next: Theme = currentTheme() === "day" ? "night" : "day";
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}

    const run = () => applyTheme(next);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = ref.current;
    if (reduce || !el || !("startViewTransition" in document)) {
      run();
      return;
    }

    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );
    const s = document.documentElement.style;
    s.setProperty("--vt-x", `${x}px`);
    s.setProperty("--vt-y", `${y}px`);
    s.setProperty("--vt-r", `${radius}px`);

    document.startViewTransition(run);
  };

  const isDay = theme === "day";

  return (
    <button
      ref={ref}
      type="button"
      role="switch"
      data-theme-toggle
      aria-checked={isDay}
      aria-label="Day mode"
      title={isDay ? "Switch to night" : "Switch to day"}
      onClick={toggle}
      // 44px tall hit area around a 32px pill.
      className="group inline-flex h-11 items-center"
    >
      <span className="relative inline-flex h-8 w-16 items-center rounded-full border border-rule-strong bg-ink p-[3px] transition-colors duration-[--duration-swift] ease-swift group-hover:border-signal">
        <span className="theme-knob flex size-[1.625rem] items-center justify-center rounded-full bg-signal text-signal-contrast">
          <Moon aria-hidden="true" className="theme-icon-night size-3.5" strokeWidth={2.25} />
          <Sun aria-hidden="true" className="theme-icon-day size-3.5" strokeWidth={2.25} />
        </span>
      </span>
    </button>
  );
}
