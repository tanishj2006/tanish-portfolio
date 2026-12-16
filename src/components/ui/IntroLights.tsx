"use client";
// src/components/ui/IntroLights.tsx — S9 "Lights on" (first visit only)
//
//   0.0s  one amber dot fades in at the centre of the screen
//   0.3s  it beats once (a ring ripples out)
//   0.65s it bursts: the portrait's dots fly out of it and assemble, face
//         first (DotPortrait); the name rises behind as they land
//   ~1.3s the nav and the hero copy fade up
//
// Armed before paint by the theme script (<html data-intro="play">). A
// click, tap, key or scroll skips straight to the end. Reduced motion and
// return visits within 30 days never see it.

import { useEffect, useRef, useState } from "react";
import { useSmoothScroll } from "@/components/providers/SmoothScroll";
import { intro } from "@/lib/intro";
import { INTRO_KEY } from "@/lib/theme";

const BEAT_MS = 650; // fade in + one beat, before the burst
const NAME_AFTER = 250; // name starts rising this long after the burst
const COPY_AFTER = 450; // nav and copy, after the burst
const READY_TIMEOUT = 1800; // portrait never ready: give up gracefully

export default function IntroLights() {
  const [on, setOn] = useState(false);
  const [gone, setGone] = useState(false);
  const dot = useRef<HTMLDivElement>(null);
  const { stop, start } = useSmoothScroll();

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.intro !== "play") return;

    try {
      localStorage.setItem(INTRO_KEY, String(Date.now()));
    } catch {}
    stop();
    window.scrollTo(0, 0);
    // Mounting the seed dot is the point of this effect; the rest is timers.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOn(true);

    const timers: number[] = [];
    let done = false;
    const later = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));

    const finish = () => {
      if (done) return;
      done = true;
      delete root.dataset.intro;
      start();
      setGone(true);
      cleanup();
    };
    const skip = () => {
      if (done) return;
      intro.skip();
      finish();
    };

    const t0 = performance.now();
    let unready: (() => void) | null = null;
    const go = () => {
      const wait = Math.max(0, BEAT_MS - (performance.now() - t0));
      later(wait, () => {
        if (done) return;
        intro.burst(window.innerWidth / 2, window.innerHeight / 2);
        dot.current?.setAttribute("data-burst", "");
        later(NAME_AFTER, () => {
          if (!done) root.dataset.intro = "name";
        });
        later(COPY_AFTER, finish);
      });
    };
    unready = intro.onReady(go);
    later(READY_TIMEOUT, () => {
      // Portrait still loading: don't hold the page hostage.
      if (!done && root.dataset.intro === "play") skip();
    });

    const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    events.forEach((ev) => window.addEventListener(ev, skip, { passive: true }));
    function cleanup() {
      timers.forEach((t) => window.clearTimeout(t));
      unready?.();
      events.forEach((ev) => window.removeEventListener(ev, skip));
    }
    return () => {
      cleanup();
      if (!done) {
        delete root.dataset.intro;
        start();
      }
    };
  }, [stop, start]);

  if (!on || gone) return null;
  return (
    <div ref={dot} aria-hidden="true" className="intro-seed">
      <span className="intro-ring" />
    </div>
  );
}
