"use client";
// src/components/sections/Hero.tsx — S1: the city-light portrait
//
// Three layers (click the portrait to scatter it, see DotPortrait):
//   back   the giant name (the <h1>), faint, letters glitch on hover
//   middle <DotPortrait>, head at ~64% across on desktop, leaning toward the
//          text column; below the text on phones
//   front  eyebrow, theme-aware tagline, SEO lede, CTAs, availability
//
// All text is server-rendered. The portrait only decorates.
// Motion: masked entrance for the name, fades for the text (after the
// signature intro on a first visit), and a light
// scroll parallax (name and portrait drift slower than the page). Under
// prefers-reduced-motion everything is static at its end state.

import { useRef } from "react";
import { useGSAPContext } from "@/hooks/useGSAPContext";
import { gsap } from "@/lib/gsap";
import { hero } from "@/lib/content";
import DotPortrait from "@/components/ui/DotPortrait";

const NAME = ["TANISH", "JAIN"] as const;

function GlitchWord({ word }: { word: string }) {
  return (
    <>
      {word.split("").map((ch, i) => (
        <span key={i} className="glitch-char" data-char={ch}>
          {ch}
        </span>
      ))}
    </>
  );
}

export default function Hero() {
  const root = useRef<HTMLElement>(null);

  useGSAPContext(
    (ctx) => {
      const reduced = !ctx.conditions?.motion;
      const lines = gsap.utils.toArray<HTMLElement>("[data-hero-line]");
      const fades = gsap.utils.toArray<HTMLElement>("[data-hero-fade]");

      // Pin both components (y and yPercent) so GSAP owns the whole transform;
      // see the v2 note: a bare yPercent tween reads the matrix as pixels.
      if (reduced) {
        gsap.set(lines, { yPercent: 0, y: 0 });
        gsap.set(fades, { opacity: 1, y: 0 });
        return;
      }

      const intro = gsap
        .timeline({ paused: true, defaults: { ease: "expo.out" } })
        .fromTo(lines, { yPercent: 115, y: 0 }, { yPercent: 0, y: 0, duration: 1.2, stagger: 0.09 })
        .fromTo(fades, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.07 }, "-=0.8");

      // First visit: wait for the signature curtain to start lifting.
      if (document.documentElement.dataset.intro === "play") {
        window.addEventListener("tj:intro-done", () => intro.play(), { once: true });
      } else {
        intro.play();
      }

      const scrub = {
        trigger: root.current,
        start: "top top",
        end: "bottom top",
        scrub: true,
      };
      gsap.to("[data-hero-name]", { yPercent: 22, ease: "none", scrollTrigger: scrub });
      gsap.to("[data-hero-portrait]", { y: 80, ease: "none", scrollTrigger: scrub });
    },
    { scope: root, media: true },
  );

  return (
    <header
      ref={root}
      id="hero"
      className="relative isolate overflow-hidden pt-[var(--nav-h)] lg:min-h-dvh"
    >
      <noscript>
        <style>{`[data-hero-line]{transform:none!important}[data-hero-fade]{opacity:1!important;transform:none!important}`}</style>
      </noscript>

      {/* ── Back: the giant name ─────────────────────────────────────── */}
      <h1
        data-hero-name
        className="hero-name relative z-0 gutter pt-6 font-display font-extrabold uppercase select-none lg:absolute lg:inset-x-0 lg:top-[calc(var(--nav-h)+1.25rem)] lg:pt-0"
      >
        <span className="sr-only">Tanish Jain, {hero.role}</span>
        <span className="line-clip" aria-hidden="true">
          <span data-hero-line className="block whitespace-nowrap" style={{ transform: "translateY(115%)" }}>
            <GlitchWord word={NAME[0]} />
          </span>
        </span>
        <span className="hero-name-2 line-clip" aria-hidden="true">
          <span data-hero-line className="block whitespace-nowrap pl-[0.9em] lg:pl-[1.55em]" style={{ transform: "translateY(115%)" }}>
            <GlitchWord word={NAME[1]} />
          </span>
        </span>
      </h1>

      {/* ── Front: copy ──────────────────────────────────────────────── */}
      <div className="hero-copy pointer-events-none relative z-10 gutter pt-8 lg:flex lg:min-h-[calc(100dvh-var(--nav-h))] lg:flex-col lg:justify-end lg:pt-0 lg:pb-[max(3rem,9vh)]">
        <div className="pointer-events-auto flex max-w-[34rem] flex-col gap-6 lg:max-w-[25rem] xl:max-w-[33rem]">
          <p data-hero-fade className="eyebrow opacity-0" style={{ transform: "translateY(10px)" }}>
            {hero.eyebrow}
          </p>

          <p
            data-hero-fade
            className="font-display text-[clamp(2.75rem,5vw,5rem)] leading-[0.94] font-extrabold tracking-[-0.045em] text-balance text-chalk opacity-0"
            style={{ transform: "translateY(10px)" }}
          >
            <span className="tagline-night">{hero.taglineNight}</span>
            <span className="tagline-day">{hero.taglineDay}</span>{" "}
            <span className="text-signal">{hero.taglineAccent}</span> {hero.taglineEnd}
          </p>

          <p
            data-hero-fade
            className="max-w-[32rem] text-[0.9375rem] leading-relaxed text-ash opacity-0"
            style={{ transform: "translateY(10px)" }}
          >
            {hero.lede}
          </p>

          <div
            data-hero-fade
            className="flex flex-wrap items-center gap-3 opacity-0"
            style={{ transform: "translateY(10px)" }}
          >
            <a
              href={hero.ctaPrimary.href}
              className="inline-flex h-12 items-center rounded-full bg-signal px-6 text-[0.9375rem] font-medium text-signal-contrast transition-transform duration-[--duration-swift] ease-swift hover:-translate-y-0.5"
            >
              {hero.ctaPrimary.label}
            </a>
            <a
              href={hero.ctaSecondary.href}
              className="inline-flex h-12 items-center rounded-full border border-rule-strong px-6 text-[0.9375rem] text-chalk transition-colors duration-[--duration-swift] ease-swift hover:border-signal"
            >
              {hero.ctaSecondary.label}
            </a>
            <span className="ml-1 inline-flex items-center gap-2.5">
              <span className="relative flex size-2 shrink-0">
                <span className="absolute inset-0 animate-ping rounded-full bg-signal opacity-60" />
                <span className="relative size-2 rounded-full bg-signal" />
              </span>
              <span className="eyebrow text-slate">{hero.status}</span>
            </span>
          </div>
        </div>
      </div>

      {/* ── Middle: the portrait ─────────────────────────────────────────
          Stacked layouts (below lg) rearrange in CSS: TANISH on top, then the
          portrait with JAIN beside its head (no overlap), then the copy.
          Desktop is untouched. */}
      <div data-hero-portrait className="hero-portrait">
        <DotPortrait src="/me/portrait.png" className="absolute inset-0" />
      </div>

      {/* ── Scroll hint ──────────────────────────────────────────────── */}
      <span
        aria-hidden="true"
        className="eyebrow absolute right-[var(--gutter-lg)] bottom-8 z-10 hidden lg:block"
      >
        Scroll ↓
      </span>
    </header>
  );
}
