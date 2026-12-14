"use client";
// src/components/layout/SignatureIntro.tsx — first-visit signature
//
// Server-rendered but invisible unless <html data-intro="play">, which the
// head script sets only for a first visit with motion allowed. So returning
// visitors, reduced-motion users and no-JS readers never see it.
//
// While the signature writes (~2s), the page loads behind it: fonts, the
// portrait data and the colour photo. The curtain lifts once BOTH the
// signature has finished and the assets are ready, capped at 4s in total.
// Skip: the button, Esc, or a click anywhere.
//
// Handshake with the page:
//   data-intro="play"    overlay up, scrolling stopped
//   data-intro="lifting" curtain moving; 'tj:intro-done' fires now, so the
//                        hero text and the portrait lights start as it lifts
//   data-intro="done"    overlay gone

import { useEffect, useRef } from "react";
import { useSmoothScroll } from "@/components/providers/SmoothScroll";
import { INTRO_KEY } from "@/lib/theme";
import { SIGNATURE_STROKES, SIGNATURE_VIEWBOX } from "@/lib/signature";

const DRAW_MS = 1900; // pen time, shared across strokes by length
const LIFT_GAP_MS = 70; // pen lifts between strokes
const START_MS = 250;
const HOLD_MS = 350; // let the finished signature sit for a beat
const MAX_MS = 4000;
const LIFT_MS = 900;
const PRELOAD = ["/me/portrait.png", "/me/photo.webp"];

const TOTAL_LEN = SIGNATURE_STROKES.reduce((a, s) => a + s.length, 0);
const TIMING = (() => {
  let t = START_MS;
  return SIGNATURE_STROKES.map((s) => {
    const dur = (s.length / TOTAL_LEN) * DRAW_MS;
    const out = { delay: t, dur };
    t += dur + LIFT_GAP_MS;
    return out;
  });
})();
const SIGN_DONE_MS =
  TIMING[TIMING.length - 1].delay + TIMING[TIMING.length - 1].dur + HOLD_MS;

export default function SignatureIntro() {
  const ref = useRef<HTMLDivElement>(null);
  const { stop, start } = useSmoothScroll();

  useEffect(() => {
    const root = document.documentElement;
    const el = ref.current;
    if (root.dataset.intro !== "play" || !el) return;

    let lifted = false;
    const timers: number[] = [];

    // Child effects run before <SmoothScroll>'s own, so Lenis may not exist
    // yet on this tick. Stop it on the next frame instead.
    const stopRaf = requestAnimationFrame(() => {
      if (!lifted) stop();
    });

    const lift = () => {
      if (lifted) return;
      lifted = true;
      try {
        localStorage.setItem(INTRO_KEY, "1");
      } catch {}
      root.dataset.intro = "lifting";
      window.dispatchEvent(new Event("tj:intro-done"));
      timers.push(
        window.setTimeout(() => {
          root.dataset.intro = "done";
          start();
          root.style.removeProperty("overflow"); // pre-Lenis fallback, if used
        }, LIFT_MS),
      );
    };

    const wait = (ms: number) =>
      new Promise<void>((r) => timers.push(window.setTimeout(r, ms)));
    const load = (src: string) => {
      const img = new Image();
      img.src = src;
      return img.decode().catch(() => undefined);
    };

    const ready = Promise.all([
      wait(SIGN_DONE_MS),
      document.fonts?.ready ?? Promise.resolve(),
      ...PRELOAD.map(load),
    ]);
    void Promise.race([ready, wait(MAX_MS)]).then(lift);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") lift();
    };
    window.addEventListener("keydown", onKey);
    el.addEventListener("click", lift);

    return () => {
      cancelAnimationFrame(stopRaf);
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("keydown", onKey);
      el.removeEventListener("click", lift);
    };
  }, [stop, start]);

  return (
    <div ref={ref} className="sig-intro" aria-hidden="true">
      <svg
        viewBox={SIGNATURE_VIEWBOX}
        className="sig-svg"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {SIGNATURE_STROKES.map((s, i) => (
          <path
            key={i}
            d={s.d}
            pathLength={1}
            className="sig-path"
            style={{
              animationDelay: `${TIMING[i].delay}ms`,
              animationDuration: `${TIMING[i].dur}ms`,
            }}
          />
        ))}
      </svg>
      <span className="sig-skip eyebrow">Skip ↵</span>
    </div>
  );
}
