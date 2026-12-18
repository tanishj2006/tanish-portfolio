"use client";
// src/components/ui/DotWordmark.tsx — the footer's giant dotted "tanish.dev"
//
// The page opens with Tanish in dots and closes with his name in dots. The
// word is rasterised once per size into a dot grid; the full stop is amber.
// Hover pushes dots away from the cursor and they spring back, like the hero
// portrait. The loop sleeps when nothing is moving. Real text sits underneath
// for screen readers; the canvas is decorative.

import { useEffect, useRef } from "react";

const TAU = Math.PI * 2;

export default function DotWordmark({ text }: { text: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const w = wrap.current;
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!w || !c || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;

    let W = 0;
    let H = 0;
    let step = 8;
    let hx = new Float32Array(0);
    let hy = new Float32Array(0);
    let accent = new Uint8Array(0);
    let ox = new Float32Array(0);
    let oy = new Float32Array(0);
    let vx = new Float32Array(0);
    let vy = new Float32Array(0);
    let n = 0;
    let dot = "#f2ede4";
    let amber = "#ffb547";
    const ptr = { x: -1e4, y: -1e4, on: false };
    let raf = 0;

    const colors = () => {
      const cs = getComputedStyle(root);
      dot = cs.getPropertyValue("--color-chalk").trim() || dot;
      amber = cs.getPropertyValue("--color-signal").trim() || amber;
    };

    const build = () => {
      W = w.offsetWidth;
      // Not laid out yet (e.g. mid page transition): the ResizeObserver
      // calls build again once it has a size.
      if (W < 40) return;
      step = Math.max(5, Math.min(10, W / 130));
      // Fit the word to the width.
      const probe = document.createElement("canvas").getContext("2d");
      if (!probe) return;
      // Resolved family (the CSS variable holds var() references canvas can't read).
      const family = getComputedStyle(w).fontFamily || "sans-serif";
      probe.font = `800 100px ${family}`;
      const size = (100 * W) / probe.measureText(text).width;
      H = Math.round(size * 0.92);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
      c.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cols = Math.floor(W / step);
      const rows = Math.floor(H / step);
      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const o = off.getContext("2d", { willReadFrequently: true });
      if (!o) return;
      o.scale(cols / W, rows / H);
      o.font = `800 ${size}px ${family}`;
      o.textBaseline = "alphabetic";
      // Letters in white, the full stop in a marker colour so it can be amber.
      const dotAt = text.lastIndexOf(".");
      const before = dotAt >= 0 ? text.slice(0, dotAt) : text;
      o.fillStyle = "#fff";
      o.fillText(before, 0, H * 0.78);
      if (dotAt >= 0) {
        const bx = o.measureText(before).width;
        o.fillStyle = "#f00";
        o.fillText(".", bx, H * 0.78);
        o.fillStyle = "#fff";
        o.fillText(text.slice(dotAt + 1), bx + o.measureText(".").width, H * 0.78);
      }
      // Keep every "i" an i. On phones a dot row is ~5px, taller than the
      // gap between the i's dot and its stem, so the two merged into an "l".
      // Clear a band just above the x-height across each i, at least one
      // full dot row tall (it only trims the bottom of the dot).
      const xh = o.measureText("x").actualBoundingBoxAscent;
      const gap = step * 1.2;
      for (let k = text.indexOf("i"); k >= 0; k = text.indexOf("i", k + 1)) {
        const ix = o.measureText(text.slice(0, k)).width;
        o.clearRect(ix, H * 0.78 - xh * 1.02 - gap, o.measureText("i").width, gap);
      }

      const data = o.getImageData(0, 0, cols, rows).data;
      const xs: number[] = [];
      const ys: number[] = [];
      const am: number[] = [];
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const i = (y * cols + x) * 4;
          if (data[i + 3] < 110) continue;
          xs.push((x + 0.5) * step);
          ys.push((y + 0.5) * step);
          am.push(data[i + 1] < 100 ? 1 : 0);
        }
      n = xs.length;
      hx = Float32Array.from(xs);
      hy = Float32Array.from(ys);
      accent = Uint8Array.from(am);
      ox = new Float32Array(n);
      oy = new Float32Array(n);
      vx = new Float32Array(n);
      vy = new Float32Array(n);
      colors();
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const r = step * 0.34;
      for (const pass of [0, 1]) {
        ctx.fillStyle = pass ? amber : dot;
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          if (accent[i] !== pass) continue;
          const x = hx[i] + ox[i];
          const y = hy[i] + oy[i];
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, TAU);
        }
        ctx.fill();
      }
    };

    const R = 110;
    const frame = () => {
      raf = 0;
      let energy = 0;
      for (let i = 0; i < n; i++) {
        let ax = -ox[i] * 0.06;
        let ay = -oy[i] * 0.06;
        if (ptr.on) {
          const dx = hx[i] + ox[i] - ptr.x;
          const dy = hy[i] + oy[i] - ptr.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < R * R) {
            const d = Math.sqrt(d2) || 1;
            const f = (1 - d / R) ** 2 * 3.4;
            ax += (dx / d) * f;
            ay += (dy / d) * f;
          }
        }
        vx[i] = (vx[i] + ax) * 0.82;
        vy[i] = (vy[i] + ay) * 0.82;
        ox[i] += vx[i];
        oy[i] += vy[i];
        energy += Math.abs(vx[i]) + Math.abs(vy[i]) + Math.abs(ox[i]) + Math.abs(oy[i]);
      }
      draw();
      if (ptr.on || energy > n * 0.02) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (!raf && !reduce) raf = requestAnimationFrame(frame);
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = c.getBoundingClientRect();
      ptr.x = e.clientX - r.left;
      ptr.y = e.clientY - r.top;
      ptr.on = true;
      wake();
    };
    const leave = () => {
      ptr.on = false;
      wake();
    };

    const ro = new ResizeObserver(build);
    ro.observe(w);
    const mo = new MutationObserver(() => {
      colors();
      draw();
    });
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    void document.fonts?.ready.then(build);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerleave", leave);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerleave", leave);
    };
  }, [text]);

  return (
    <div ref={wrap} className="font-display relative w-full">
      <canvas ref={canvas} aria-hidden="true" className="block w-full" />
      <span className="sr-only">{text}</span>
    </div>
  );
}
