"use client";
// src/components/ui/ScrollTicker.tsx — a marquee that follows the scroll
//
// Drifts left on its own; scrolling speeds it up, and scrolling back up turns
// it around. Hover slows it. One transform per frame on one element, and the
// loop only runs while the band is on screen. Reduced motion: it stands
// still (the list is still fully readable, wrapping is not needed because
// the first copy starts at the left edge).

import { Fragment, useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

const BASE = 38; // px/s at rest

export default function ScrollTicker({ items, className = "" }: { items: readonly string[]; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const w = wrap.current;
    const t = track.current;
    const f = first.current;
    if (!w || !t || !f) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let x = 0;
    let dir = -1;
    let boost = 0;
    let hover = false;
    let lastY = window.scrollY;
    let half = f.offsetWidth;
    let on = false;

    const tick = (_time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs, 50) / 1000;
      const y = window.scrollY;
      const v = (y - lastY) / Math.max(dt, 0.001);
      lastY = y;
      if (Math.abs(v) > 20) dir = v > 0 ? -1 : 1;
      boost += (Math.min(Math.abs(v) * 0.35, 900) - boost) * 0.08;
      const speed = (BASE + boost) * (hover ? 0.3 : 1);
      x += dir * speed * dt;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      t.style.transform = `translate3d(${x}px,0,0)`;
    };

    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !on) {
        lastY = window.scrollY;
        gsap.ticker.add(tick);
        on = true;
      } else if (!e.isIntersecting && on) {
        gsap.ticker.remove(tick);
        on = false;
      }
    });
    io.observe(w);
    const ro = new ResizeObserver(() => {
      half = f.offsetWidth;
    });
    ro.observe(f);
    const enter = () => (hover = true);
    const leave = () => (hover = false);
    w.addEventListener("pointerenter", enter);
    w.addEventListener("pointerleave", leave);

    return () => {
      io.disconnect();
      ro.disconnect();
      if (on) gsap.ticker.remove(tick);
      w.removeEventListener("pointerenter", enter);
      w.removeEventListener("pointerleave", leave);
    };
  }, []);

  const copy = (hidden: boolean, ref?: React.Ref<HTMLUListElement>) => (
    <ul ref={ref} aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {items.map((item, i) => (
        <Fragment key={`${item}-${i}`}>
          <li className="eyebrow whitespace-nowrap px-7 text-slate">{item}</li>
          <li aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-signal" />
        </Fragment>
      ))}
    </ul>
  );

  return (
    <div ref={wrap} className={`overflow-hidden ${className}`}>
      <div ref={track} className="flex w-max will-change-transform">
        {copy(false, first)}
        {/* Decorative repeat so the loop is seamless; read once. */}
        {copy(true)}
      </div>
    </div>
  );
}
