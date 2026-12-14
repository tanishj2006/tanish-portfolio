"use client";
// src/components/ui/CursorRing.tsx — ember ring that trails the pointer
//
// Replaces the system cursor on a fine pointer: an exact 6px dot (no lag, so
// pointing stays precise) plus a ring that trails it and grows over anything
// clickable. Text fields keep the native I-beam. On touch screens and under
// prefers-reduced-motion nothing changes and the system cursor stays.
// The rAF loop sleeps once the ring has caught up, so it costs nothing idle.

import { useEffect, useRef } from "react";

const INTERACTIVE =
  "a,button,[role='switch'],input,textarea,select,label,summary,[data-cursor]";

export default function CursorRing() {
  const ref = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const dot = dotRef.current;
    if (!el || !dot) return;
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;
    const root = document.documentElement;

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
      dot.style.transform = `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -50%)`;
      root.dataset.cursor = "ring";
      if (!started) {
        x = tx;
        y = ty;
        started = true;
      }
      const target = e.target instanceof Element ? e.target : null;
      ts = target?.closest(INTERACTIVE) ? 1.75 : 1;
      el.dataset.on = "true";
      dot.dataset.on = "true";
      wake();
    };
    const onLeave = () => {
      el.dataset.on = "false";
      dot.dataset.on = "false";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      delete root.dataset.cursor;
    };
  }, []);

  return (
    <>
      <div
        ref={ref}
        aria-hidden="true"
        data-on="false"
        className="cursor-ring pointer-events-none fixed top-0 left-0 z-[9998] size-9 rounded-full border-[1.5px] border-ember print:hidden"
      />
      <div
        ref={dotRef}
        aria-hidden="true"
        data-on="false"
        className="cursor-ring pointer-events-none fixed top-0 left-0 z-[9998] size-1.5 rounded-full bg-ember print:hidden"
      />
    </>
  );
}
