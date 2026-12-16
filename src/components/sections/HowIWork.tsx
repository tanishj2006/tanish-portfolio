"use client";
// src/components/sections/HowIWork.tsx — S2: How I work
//
// One continuous scroll story:
//   1. Fall     one amber dot leaves the hero portrait (src/lib/thread.ts) and
//               drops, on a scroll-scrubbed curve, onto the statement.
//   2. Light    it lands with a soft ring. While the panel is pinned (desktop)
//               the statement fills word by word and a dot city along the
//               bottom switches its windows on left to right, a beat behind
//               the words so the eye reads first.
//   3. Thread   when the pin releases the dot slides to the top of the steps
//               and becomes the head of an amber line that draws down beside
//               01–04, lighting each row as it passes.
//
// Scrolling back reverses all of it, including the dot flying home into the
// portrait. Each word warms up like a filament as it lights (dim -> brief
// amber -> cream) and the statement drifts up ~24px over the pin.
// (The earlier scroll-speed skew is kept at git tag `s2-skew`.)
//
// Mobile: no pin; the same story plays as a plain scrubbed reveal.
// Reduced motion or prefers-contrast: more: everything static and fully lit,
// no dot. All text is server-rendered.

import { useEffect, useRef } from "react";
import { useGSAPContext } from "@/hooks/useGSAPContext";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { howIWork, tokenize } from "@/lib/content";
import { thread } from "@/lib/thread";
import { sound } from "@/lib/sound";
import { createSkyline, type Skyline } from "@/lib/skyline";

const WORD_DIM = 0.16;
const DRIFT = 12; // px either side of rest, desktop pin only

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => t * t * (3 - 2 * t);

export default function HowIWork() {
  const root = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const statement = useRef<HTMLParagraphElement>(null);
  const land = useRef<HTMLSpanElement>(null);
  const skyCanvas = useRef<HTMLCanvasElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  const sky = useRef<Skyline | null>(null);
  const skyProgress = useRef(0);

  // The skyline is a plain canvas renderer; it lives outside the GSAP context
  // so a breakpoint change does not rebuild the city.
  useEffect(() => {
    if (!skyCanvas.current) return;
    sky.current = createSkyline(skyCanvas.current, skyProgress.current);
    return () => {
      sky.current?.destroy();
      sky.current = null;
    };
  }, []);

  useGSAPContext(
    (ctx) => {
      const words = gsap.utils.toArray<HTMLElement>("[data-word]");
      const rows = gsap.utils.toArray<HTMLElement>("[data-step]");
      const setSky = (p: number) => {
        skyProgress.current = clamp01(p);
        sky.current?.setProgress(skyProgress.current);
      };

      // ── Static: reduced motion, or a reader who asked for contrast ─────
      if (!ctx.conditions?.motion || ctx.conditions?.highContrast) {
        gsap.set(words, { opacity: 1, "--heat": "0%" });
        gsap.set(fill.current, { scaleY: 1 });
        rows.forEach((r) => r.setAttribute("data-on", ""));
        setSky(1);
        thread.setHidden(false);
        if (dot.current) dot.current.style.opacity = "0";
        return;
      }

      const desktop = !!ctx.conditions?.desktop;
      list.current?.setAttribute("data-armed", "");

      // ── 2. Words + city ──────────────────────────────────────────────
      const fillTl = gsap.timeline({
        // The city runs a beat behind the words.
        onUpdate: () => setSky((fillTl.progress() - 0.06) / 0.81),
        scrollTrigger: desktop
          ? {
              trigger: root.current,
              start: "top top",
              end: "+=180%",
              pin: panel.current,
              pinSpacing: true,
              pinType: "fixed",
              anticipatePin: 1,
              scrub: 0.6,
              invalidateOnRefresh: true,
            }
          : {
              trigger: panel.current,
              start: "top 35%",
              // Done before the dot leaves for the steps (list "top bottom").
              end: "bottom bottom",
              scrub: 0.6,
              invalidateOnRefresh: true,
            },
      });
      // Filament: each word fades up while heating to amber, then cools to
      // cream. --heat drives a color-mix in CSS (.filament), so a theme
      // switch mid-scroll still resolves to the right colours. With a 0.35
      // stagger only one or two words are hot at once.
      words.forEach((w, i) => {
        const at = i * 0.35;
        fillTl
          .fromTo(w, { opacity: WORD_DIM }, { opacity: 1, duration: 0.45, ease: "none" }, at)
          .fromTo(w, { "--heat": "0%" }, { "--heat": "100%", duration: 0.45, ease: "power1.in" }, at)
          .to(w, { "--heat": "0%", duration: 0.9, ease: "power1.out" }, at + 0.45);
      });
      // Slow drift: the statement rises a little while the city stays put.
      if (desktop) {
        fillTl.fromTo(
          statement.current,
          { y: DRIFT },
          { y: -DRIFT, duration: fillTl.duration(), ease: "none" },
          0,
        );
      }
      // Hold fully lit for the last stretch of the pin.
      // Long enough for the last word to finish cooling back to cream.
      fillTl.to({}, { duration: Math.max(1.6, fillTl.duration() * 0.15) });

      // ── Progress sources for the dot ─────────────────────────────────
      const fall = ScrollTrigger.create({
        trigger: root.current,
        start: "top 85%",
        end: desktop ? "top top" : "top 35%",
        invalidateOnRefresh: true,
      });
      const transit = ScrollTrigger.create({
        trigger: list.current,
        start: "top bottom",
        end: "top 70%",
        invalidateOnRefresh: true,
      });
      const draw = ScrollTrigger.create({
        trigger: list.current,
        start: "top 70%",
        end: "bottom 70%",
        invalidateOnRefresh: true,
      });

      const thresholds: number[] = [];
      const measureRows = () => {
        const l = list.current?.getBoundingClientRect();
        thresholds.length = 0;
        rows.forEach((r) => {
          const rr = r.getBoundingClientRect();
          thresholds.push(l && l.height ? (rr.top - l.top + rr.height * 0.35) / l.height : 0);
        });
      };
      ScrollTrigger.addEventListener("refresh", measureRows);
      measureRows();

      const landPoint = () => {
        const r = land.current?.getBoundingClientRect();
        return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: 0, y: 0 };
      };
      const headPoint = (c: number) => {
        const r = track.current?.getBoundingClientRect();
        return r ? { x: r.left + r.width / 2, y: r.top + c * r.height } : { x: 0, y: 0 };
      };

      // Seeded from the current scroll so a reload mid-page does not ring.
      let lastFall = fall.progress;
      let docked = false;
      let wasDocked = false; // for the dock "ping"
      let landed = false;
      const onRow = rows.map(() => false);

      // ── 1 + 3. The dot, recomputed from live layout every frame ───────
      const render = () => {
        const el = dot.current;
        if (!el) return;
        const a = fall.progress;
        const t = transit.progress;
        const c = draw.progress;

        // Line + rows
        if (fill.current) fill.current.style.transform = `scaleY(${c})`;
        rows.forEach((row, i) => {
          const on = c > 0 && c >= thresholds[i];
          if (on !== onRow[i]) {
            onRow[i] = on;
            row.toggleAttribute("data-on", on);
          }
        });

        thread.setHidden(a > 0);
        if (a <= 0) {
          el.style.opacity = "0";
          lastFall = 0;
          landed = false;
          return;
        }

        const B = landPoint();
        let x: number;
        let y: number;
        let size = 1;

        if (a < 1) {
          const A = thread.anchor() ?? { x: B.x, y: B.y - window.innerHeight, r: 3 };
          // Pops up and away from the portrait, then drops.
          const C = { x: lerp(A.x, B.x, 0.55), y: Math.min(A.y, B.y) - 80 };
          const e = Math.pow(a, 1.5);
          const u = 1 - e;
          x = u * u * A.x + 2 * u * e * C.x + e * e * B.x;
          y = u * u * A.y + 2 * u * e * C.y + e * e * B.y;
          // Grows from a portrait dot to the thread dot early in the fall.
          size = lerp(Math.max(0.35, (A.r * 2) / 10), 1, clamp01(a / 0.2));
          landed = false;
        } else if (t <= 0) {
          x = B.x;
          y = B.y;
          if (!landed && lastFall < 1) {
            landed = true;
            gsap.fromTo(
              ring.current,
              { scale: 0.6, opacity: 0.7 },
              { scale: 5, opacity: 0, duration: 0.9, ease: "power2.out" },
            );
          }
        } else if (c <= 0) {
          const H0 = headPoint(0);
          const e = easeInOut(t);
          x = lerp(B.x, H0.x, e);
          y = lerp(B.y, H0.y, e);
        } else {
          // On the line, or travelling on through later sections' legs,
          // each one starting from where the previous one left the dot.
          const P = headPoint(c);
          x = P.x;
          y = P.y;
          for (const leg of thread.legs()) {
            const lp = clamp01(leg.progress());
            if (lp <= 0) break;
            const Q = leg.point();
            if (!Q) break;
            const e = easeInOut(lp);
            let qy = Q.y;
            // Phones: sections are long, so a leg's start can already be
            // above the screen while its target is still below it. Mid-flight,
            // hold both ends on screen so the dot rides down the page with
            // the reader instead of vanishing and reappearing at the target.
            if (lp < 1 && window.innerWidth < 768) {
              const top = 84;
              const bottom = window.innerHeight - 48;
              y = Math.min(bottom, Math.max(top, y));
              qy = Math.min(bottom, Math.max(top, qy));
            }
            x = lerp(x, Q.x, e);
            y = lerp(y, qy, e);
            docked = !!Q.docked && lp >= 1;
            if (lp < 1) break;
          }
        }
        lastFall = a;

        // Off screen (e.g. the line's end once S2 has scrolled away): hide it,
        // so a dot frozen at the edge never lingers after the ticker stops.
        const off = y < -24 || y > window.innerHeight + 24;
        el.style.opacity = off || docked ? "0" : "1";
        if (docked && !wasDocked) sound.ping();
        wasDocked = docked;
        docked = false;
        el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${size})`;
      };

      // Tick while S2 (or a later section carrying the dot) is near the
      // viewport. thread.ts runs one shared ticker for all of them.
      thread.setRender(render);
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => thread.setActive("s2", self.isActive),
      });
      render();

      void document.fonts?.ready.then(() => ScrollTrigger.refresh());

      return () => {
        thread.setActive("s2", false);
        thread.setRender(null);
        ScrollTrigger.removeEventListener("refresh", measureRows);
        thread.setHidden(false);
        list.current?.removeAttribute("data-armed");
        rows.forEach((r) => r.removeAttribute("data-on"));
      };
    },
    { scope: root, media: true },
  );

  let wordIndex = 0;

  return (
    <section ref={root} id="how-i-work" aria-labelledby="how-i-work-title" className="relative bg-void">
      {/* ── Pinned panel: statement over the dot city ───────────────────── */}
      <div ref={panel} className="relative flex min-h-dvh flex-col pt-24 md:pt-28">
        <div className="gutter">
          <div className="flex items-baseline justify-between rule-b pb-3">
            <h2 id="how-i-work-title" className="eyebrow">
              {howIWork.index} <span className="text-chalk">/ {howIWork.title}</span>
            </h2>
            <span className="numeric text-label-sm text-ash tracking-eyebrow-wide">
              {howIWork.kicker}
            </span>
          </div>
        </div>

        <div className="gutter flex flex-1 items-center py-12 md:py-16">
          <p
            ref={statement}
            className="relative font-display max-w-[20ch] pl-10 text-headline font-medium tracking-editorial md:max-w-[24ch] md:pl-0"
          >
            {/* Where the thread dot lands: it sits here like a lit bullet. */}
            {/* Mobile: a hanging bullet on the steps' track line, so the dot drops
                down the margin instead of across the words. */}
            <span
              ref={land}
              aria-hidden="true"
              className="absolute left-[calc(0.6875rem-0.35em)] top-[0.3em] h-[0.66em] w-[0.7em] md:static md:inline-block"
            />
            {tokenize(howIWork.statement).map((token) => {
              const key = wordIndex++;
              return (
                <span
                  key={key}
                  data-word
                  style={{ opacity: WORD_DIM }}
                  className={token.emphasis ? "inline-block text-signal" : "filament inline-block"}
                >
                  {token.text}
                  <span className="inline-block w-[0.25em] whitespace-pre"> </span>
                </span>
              );
            })}
          </p>
        </div>

        <canvas
          ref={skyCanvas}
          aria-hidden="true"
          className="block h-[18vh] w-full md:h-[min(30vh,17.5rem)]"
        />
      </div>

      {/* ── The four steps, threaded ───────────────────────────────────── */}
      <div className="gutter pb-24 pt-16 md:pb-32 md:pt-24">
        <div className="relative">
          <div
            ref={track}
            aria-hidden="true"
            className="absolute bottom-0 left-[0.6875rem] top-0 w-px bg-rule"
          >
            <div
              ref={fill}
              className="absolute inset-0 origin-top bg-signal"
              style={{ transform: "scaleY(0)" }}
            />
          </div>
        <ol ref={list} className="how-steps">
          {howIWork.steps.map((step) => (
            <li
              key={step.n}
              data-step
              className="how-step grid gap-x-8 gap-y-2 py-8 pl-10 rule-b md:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1.5fr)] md:items-baseline md:py-10 md:pl-14"
            >
              <span className="how-num numeric text-label tracking-eyebrow-wide text-ash">
                {step.n}
              </span>
              <h3 className="font-display text-title font-medium">{step.title}</h3>
              <div className="flex flex-col gap-3">
                <p className="text-lead text-slate">{step.line}</p>
                <span className="eyebrow">{step.tag}</span>
              </div>
            </li>
          ))}
        </ol>
        </div>
      </div>

      {/* The travelling dot. Fixed, so it can cross section boundaries. */}
      <div ref={dot} aria-hidden="true" className="thread-dot" style={{ opacity: 0 }}>
        <div ref={ring} className="thread-ring" />
      </div>
    </section>
  );
}
