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
// Motion: masked entrance for the name, fades for the text (CSS, from first
// paint), and a light
// scroll parallax (name and portrait drift slower than the page). Under
// prefers-reduced-motion everything is static at its end state.

import { useRef } from "react";
import { useGSAPContext } from "@/hooks/useGSAPContext";
import { gsap } from "@/lib/gsap";
import { hero } from "@/lib/content";
import DotPortrait from "@/components/ui/DotPortrait";
import IntroLights from "@/components/ui/IntroLights";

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
      // The entrance (name lines rise, then the copy fades up) is pure CSS
      // (.hero-in in globals.css) so it starts at first paint instead of
      // waiting for JavaScript; on a slow phone that was ~3s of blank hero
      // and a 3.9s LCP. Only the scroll parallax lives here.
      if (!ctx.conditions?.motion) return;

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

      {/* ── Back: the giant name ─────────────────────────────────────── */}
      <h1
        data-hero-name
        className="hero-name relative z-0 gutter pt-6 font-display font-extrabold uppercase select-none lg:absolute lg:inset-x-0 lg:top-[calc(var(--nav-h)+1.25rem)] lg:pt-0"
      >
        <span className="sr-only">Tanish Jain, {hero.role}</span>
        <span className="line-clip" aria-hidden="true">
          <span data-hero-line className="block whitespace-nowrap">
            <GlitchWord word={NAME[0]} />
          </span>
        </span>
        <span className="hero-name-2 line-clip" aria-hidden="true">
          <span data-hero-line className="block whitespace-nowrap pl-[0.9em] lg:pl-[1.55em]">
            <GlitchWord word={NAME[1]} />
          </span>
        </span>
      </h1>

      {/* ── Front: copy ──────────────────────────────────────────────── */}
      <div className="hero-copy pointer-events-none relative z-10 gutter pt-8 lg:flex lg:min-h-[calc(100dvh-var(--nav-h))] lg:flex-col lg:justify-end lg:pt-0 lg:pb-[max(3rem,9vh)]">
        {/* Desktop: the copy overlaps the giant "J", so the text lets the
            pointer through (the letter's hover glitch works everywhere) and
            only the links take it. */}
        <div className="pointer-events-auto flex max-w-[34rem] flex-col gap-6 lg:pointer-events-none lg:max-w-[25rem] xl:max-w-[33rem] lg:[&_a]:pointer-events-auto">
          <p data-hero-fade className="eyebrow">
            {hero.eyebrow}
          </p>

          <p
            data-hero-fade
            className="font-display text-[clamp(2.75rem,5vw,5rem)] leading-[0.94] font-extrabold tracking-[-0.045em] text-balance text-chalk"
           
          >
            <span className="tagline-night">{hero.taglineNight}</span>
            <span className="tagline-day">{hero.taglineDay}</span>{" "}
            <span className="text-signal">{hero.taglineAccent}</span> {hero.taglineEnd}
          </p>

          <p
            data-hero-fade
            className="max-w-[32rem] text-[0.9375rem] leading-relaxed text-ash"
           
          >
            {hero.lede}
          </p>

          <div
            data-hero-fade
            className="flex flex-wrap items-center gap-3"
           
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
      {/* S9: blacks out the hero (copy, name) while the intro plays; the
          portrait and the rising name are lifted above it in CSS. */}
      <div aria-hidden="true" className="intro-cover" />
      <IntroLights />

      {/* ── Scroll hint ──────────────────────────────────────────────── */}
      <span
        aria-hidden="true"
        className="scroll-hint eyebrow absolute right-[var(--gutter-lg)] bottom-8 z-10 hidden transition-opacity duration-500 lg:block"
      >
        Scroll ↓
      </span>
    </header>
  );
}
