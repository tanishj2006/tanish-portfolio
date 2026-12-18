"use client";
// src/components/archive/Constellation.tsx — /work header
//
// The Lab's archive constellation again (labScenes), one star per repository,
// so "Everything else" in the Lab lands on the same sky. Hovering a star names
// it and opens the repo on click; hovering a row in the table below lights its
// star (via `lit`). Draws only while on screen; a still frame under reduced
// motion.

import { useEffect, useRef, useState } from "react";
import { createScene, type Colors, type Pointer } from "@/lib/labScenes";

export default function Constellation({
  names,
  urls,
  lit,
}: {
  names: string[];
  urls: string[];
  lit: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const litRef = useRef(lit);
  const [tip, setTip] = useState<{ x: number; y: number; name: string } | null>(null);
  const hoverRef = useRef(-1);

  useEffect(() => {
    litRef.current = lit;
  }, [lit]);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = createScene("constellation", names.length, false);
    let colors: Colors = { dot: "#f2ede4", accent: "#ffb547", dim: "#34303c" };
    let geo = { w: 0, h: 0, px: 0, py: 0, R: 0, g: 12 };
    const ptr: Pointer = { x: -1e4, y: -1e4, k: 0 };
    let raf = 0;
    let visible = false;

    const readColors = () => {
      const cs = getComputedStyle(document.documentElement);
      colors = {
        dot: cs.getPropertyValue("--color-chalk").trim() || colors.dot,
        accent: cs.getPropertyValue("--color-signal").trim() || colors.accent,
        dim: cs.getPropertyValue("--color-rule-strong").trim() || colors.dim,
      };
    };
    const layout = () => {
      const w = c.offsetWidth;
      const h = c.offsetHeight;
      const d = Math.min(window.devicePixelRatio || 1, 1.5);
      c.width = Math.round(w * d);
      c.height = Math.round(h * d);
      geo = { w, h, px: w / 2, py: h / 2, R: Math.min(w, h) * 0.2, g: Math.max(9, Math.min(14, Math.min(w, h) / 22)) };
      scene.build(geo);
    };
    const draw = (t: number) => {
      const d = Math.min(window.devicePixelRatio || 1, 1.5);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, geo.w, geo.h);
      scene.light?.(hoverRef.current >= 0 ? hoverRef.current : litRef.current);
      scene.draw(ctx, geo, colors, t, ptr);
    };
    const frame = (now: number) => {
      raf = 0;
      ptr.k += ((hoverRef.current >= 0 || ptr.x < -1e3 ? 0 : 1) - ptr.k) * 0.12;
      draw(now / 1000);
      if (visible && !reduce) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (reduce) draw(2);
      else if (!raf && visible) raf = requestAnimationFrame(frame);
    };

    readColors();
    layout();
    draw(2);
    const ro = new ResizeObserver(() => {
      layout();
      draw(2);
    });
    ro.observe(c);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      kick();
    });
    io.observe(c);
    const mo = new MutationObserver(() => {
      readColors();
      kick();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const onMove = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      ptr.x = x;
      ptr.y = y;
      const i = scene.hit?.(x, y) ?? -1;
      hoverRef.current = i;
      setTip(i >= 0 ? { x, y, name: names[i] } : null);
      c.style.cursor = i >= 0 ? "pointer" : "";
      kick();
    };
    const onLeave = () => {
      ptr.x = ptr.y = -1e4;
      hoverRef.current = -1;
      setTip(null);
      kick();
    };
    // Mouse: the hovered star opens. Touch has no hover, so the first tap
    // names a star and a second tap on the same star opens it.
    const onClick = (e: MouseEvent) => {
      const r = c.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const i = scene.hit?.(x, y) ?? -1;
      if (i < 0) return;
      const touch = (e as PointerEvent).pointerType !== "mouse" && hoverRef.current !== i;
      if (touch) {
        hoverRef.current = i;
        setTip({ x, y, name: names[i] });
        kick();
        return;
      }
      if (urls[i]) window.open(urls[i], "_blank", "noopener");
    };
    c.addEventListener("pointermove", onMove);
    c.addEventListener("pointerleave", onLeave);
    c.addEventListener("click", onClick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      c.removeEventListener("pointermove", onMove);
      c.removeEventListener("pointerleave", onLeave);
      c.removeEventListener("click", onClick);
    };
  }, [names, urls]);

  // A lit row repaints the still frame under reduced motion.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      canvas.current?.dispatchEvent(new Event("pointerleave"));
    }
  }, [lit]);

  return (
    <div className="relative h-[clamp(16rem,42vh,30rem)] w-full">
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      {tip && (
        <span
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[160%] whitespace-nowrap rounded-full border border-rule-strong bg-ink px-3 py-1 numeric text-label-sm text-chalk tracking-eyebrow"
          style={{ left: tip.x, top: tip.y }}
        >
          {tip.name}
        </span>
      )}
    </div>
  );
}
