"use client";
// src/components/ui/CursorRing.tsx — ember ring that trails the pointer
//
// An addition to the system cursor, never a replacement: the real cursor stays
// visible, so nothing about pointing accuracy or accessibility changes.
// Only mounts its loop on a fine pointer with motion allowed; on touch screens
// and under prefers-reduced-motion it renders an invisible, inert div.
// The rAF loop sleeps once the ring has caught up, so it costs nothing idle.

import { useEffect, useRef } from "react";

const INTERACTIVE =
  "a,button,[role='switch'],input,textarea,select,label,summary,[data-cursor]";

export default function CursorRing() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;

    let x = 0, y = 0, tx = 0, ty = 0, s = 1, ts = 1;
    let raf = 0;
    let started = false;

    const render = () => {
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      s += (ts - s) * 0.22;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${s})`;
      const settled =
        Math.abs(tx - x) < 0.1 && Math.abs(ty - y) < 0.1 && Math.abs(ts - s) < 0.01;
      raf = settled ? 0 : requestAnimationFrame(render);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(render);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX;
      ty = e.clientY;
      if (!started) {
        x = tx;
        y = ty;
        started = true;
      }
      const target = e.target instanceof Element ? e.target : null;
      ts = target?.closest(INTERACTIVE) ? 1.75 : 1;
      el.dataset.on = "true";
      wake();
    };
    const onLeave = () => {
      el.dataset.on = "false";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-on="false"
      className="cursor-ring pointer-events-none fixed top-0 left-0 z-[9998] size-8 rounded-full border-[1.5px] border-ember print:hidden"
    />
  );
}
