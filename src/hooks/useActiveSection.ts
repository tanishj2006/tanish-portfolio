"use client";
// src/hooks/useActiveSection.ts
//
// Which section the reader is in, for the nav highlight.
//
// Rule: the last tracked section whose top has passed a reading line one
// third of the way down the viewport. It is monotonic, so it stays right at
// the very bottom of the page, and it is recomputed from live geometry.
//
// Recomputed on scroll (one rAF per frame), not by IntersectionObserver.
// An observer only fires when a section enters or leaves the viewport, not
// when its top crosses a line inside it, and untracked sections (How I work,
// Currently) sit between tracked ones, so the highlight lagged a section
// behind: Contact showed ABOUT, Work showed nothing. Four rect reads per
// frame cost nothing next to the canvases.

import { useEffect, useState } from "react";

export function useActiveSection(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (!sections.length) return;

    let raf = 0;
    const recompute = () => {
      raf = 0;
      const line = window.innerHeight / 3;
      let current: string | null = null;
      for (const el of sections) {
        if (el.getBoundingClientRect().top <= line) current = el.id;
      }
      // At the very bottom the last section may never reach the line.
      const atEnd =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atEnd) current = sections[sections.length - 1].id;
      setActive((prev) => (prev === current ? prev : current));
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(recompute);
    };

    recompute();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ids]);

  return active;
}
