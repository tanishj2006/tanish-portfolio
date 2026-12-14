"use client";
// src/components/ui/DotPortrait.tsx — the city-light portrait
//
// Draws Tanish as a grid of dots on a 2D canvas. No WebGL, no dependencies.
//
// Data: /me/portrait.png is a tiny RGBA "data image" made by
// scripts/make-portrait.py. R = dot size by Night, G = dot size by Day,
// A = cutout mask. The container's CSS aspect ratio matches the image, so a
// grid point maps straight onto a pixel.
//
// Behaviour
//   - Intro: the dots switch on like city lights, sweeping up from the
//     bottom (1.4s on a first visit, 0.6s after that). Positions never leave
//     the figure, so nothing ever reads as a box.
//   - A solid silhouette in the page colour sits under the dots, so the giant
//     name passes BEHIND the figure instead of showing through the gaps.
//   - Pointer: dots are pushed away from the cursor and spring home.
//     Touch: a tap sends a ripple out from the finger.
//   - Theme: amber dots by Night (--color-signal), ink by Day (--color-chalk),
//     each with its own brightness mapping. Repaints on toggle.
//   - Reduced motion: one static frame. No intro, no physics.
// Cost: starts after the browser is idle, DPR capped at 1.5, and the rAF loop
// sleeps whenever nothing is moving or the portrait is off screen.

import { useEffect, useRef } from "react";

type Dot = {
  hx: number; // home
  hy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  delay: number; // intro stagger, 0–0.65
  n: number; // night size 0–1
  d: number; // day size 0–1
};

const INTRO_KEY = "tj-intro-seen";
const INTRO_FIRST_MS = 1400;
const INTRO_REPEAT_MS = 600;
const TAU = Math.PI * 2;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

export default function DotPortrait({
  src,
  className = "",
}: {
  src: string;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!wrap || !canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;

    let disposed = false;
    let raf = 0;
    let pixels: ImageData | null = null;
    let dots: Dot[] = [];
    let W = 0;
    let H = 0;
    let step = 7;
    let color = "#ffb547";
    let day = false;
    let onScreen = true;

    let mode: "intro" | "done" = "done";
    let introStart = 0;
    let introMs = INTRO_FIRST_MS;
    let bg = "#0b0a0f";
    let mask: HTMLCanvasElement | null = null;

    const pointer = { x: -1e4, y: -1e4, inside: false };

    const readTheme = () => {
      day = root.dataset.theme === "day";
      const cs = getComputedStyle(root);
      color =
        cs.getPropertyValue(day ? "--color-chalk" : "--color-signal").trim() ||
        color;
      bg = cs.getPropertyValue("--color-void").trim() || bg;
      buildMask();
    };

    // Silhouette in the page colour, from the data image's alpha. Drawn
    // scaled with smoothing, so its edge is soft rather than stepped.
    const buildMask = () => {
      if (!pixels) return;
      const m = mask ?? document.createElement("canvas");
      m.width = pixels.width;
      m.height = pixels.height;
      const mctx = m.getContext("2d");
      if (!mctx) return;
      mctx.clearRect(0, 0, m.width, m.height);
      mctx.fillStyle = bg;
      mctx.fillRect(0, 0, m.width, m.height);
      mctx.globalCompositeOperation = "destination-in";
      const a = mctx.createImageData(pixels.width, pixels.height);
      for (let i = 3; i < a.data.length; i += 4) a.data[i] = pixels.data[i];
      const tmp = document.createElement("canvas");
      tmp.width = m.width;
      tmp.height = m.height;
      tmp.getContext("2d")?.putImageData(a, 0, 0);
      mctx.drawImage(tmp, 0, 0);
      mctx.globalCompositeOperation = "source-over";
      mask = m;
    };

    const build = () => {
      if (!pixels) return;
      const r = wrap.getBoundingClientRect();
      W = r.width;
      H = r.height;
      if (!W || !H) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Fewer, larger dots on small screens.
      step = W < 520 ? W / 50 : W / 74;
      const iw = pixels.width;
      const ih = pixels.height;
      const px = pixels.data;
      const next: Dot[] = [];
      for (let y = step / 2; y < H; y += step) {
        for (let x = step / 2; x < W; x += step) {
          const u = Math.min(iw - 1, Math.floor((x / W) * iw));
          const v = Math.min(ih - 1, Math.floor((y / H) * ih));
          const i = (v * iw + u) * 4;
          if (px[i + 3] < 128) continue;
          next.push({
            hx: x, hy: y, x, y, vx: 0, vy: 0,
            // Bottom first, rising, with a little randomness: lights coming on.
            delay: (1 - y / H) * 0.45 + Math.random() * 0.2,
            n: px[i] / 255,
            d: px[i + 1] / 255,
          });
        }
      }
      dots = next;
    };

    const draw = (T = 1) => {
      ctx.clearRect(0, 0, W, H);
      if (mask) {
        ctx.globalAlpha = Math.min(1, T * 2);
        ctx.drawImage(mask, 0, 0, W, H);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = color;
      ctx.beginPath();
      const half = step / 2;
      for (const p of dots) {
        const on = T >= 1 ? 1 : easeOut(clamp01((T - p.delay) / 0.35));
        const r = half * (0.18 + 0.82 * (day ? p.d : p.n)) * on;
        if (r < 0.35) continue;
        ctx.moveTo(p.x + r, p.y);
        ctx.arc(p.x, p.y, r, 0, TAU);
      }
      ctx.fill();
    };

    const finishIntro = () => {
      mode = "done";
      for (const p of dots) {
        p.x = p.hx;
        p.y = p.hy;
      }
      wrap.dataset.loaded = "true";
    };

    const frame = (now: number) => {
      raf = 0;
      if (disposed) return;

      if (mode === "intro") {
        const T = clamp01((now - introStart) / introMs);
        draw(T);
        if (T >= 1) finishIntro();
        wake();
        return;
      }

      // Physics: spring home, pushed by the pointer.
      const R = W < 520 ? 60 : 90;
      let energy = 0;
      for (const p of dots) {
        let ax = (p.hx - p.x) * 0.06;
        let ay = (p.hy - p.y) * 0.06;
        if (pointer.inside) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < R * R) {
            const d = Math.sqrt(d2) || 1;
            const f = (1 - d / R) ** 2 * 3.2;
            ax += (dx / d) * f;
            ay += (dy / d) * f;
          }
        }
        p.vx = (p.vx + ax) * 0.82;
        p.vy = (p.vy + ay) * 0.82;
        p.x += p.vx;
        p.y += p.vy;
        energy += Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.hx - p.x) + Math.abs(p.hy - p.y);
      }
      draw();
      if (pointer.inside || energy > dots.length * 0.02) wake();
    };

    function wake() {
      if (!raf && onScreen && !disposed) raf = requestAnimationFrame(frame);
    }

    // ── Input ────────────────────────────────────────────────────────────
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reduce) return;
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      const pad = 60;
      pointer.inside =
        pointer.x > -pad && pointer.y > -pad && pointer.x < W + pad && pointer.y < H + pad;
      if (pointer.inside && mode === "done") wake();
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || reduce || mode !== "done") return;
      const r = canvas.getBoundingClientRect();
      const ox = e.clientX - r.left;
      const oy = e.clientY - r.top;
      const R = 140;
      for (const p of dots) {
        const dx = p.x - ox;
        const dy = p.y - oy;
        const d = Math.hypot(dx, dy) || 1;
        if (d < R) {
          const f = (1 - d / R) * 9;
          p.vx += (dx / d) * f;
          p.vy += (dy / d) * f;
        }
      }
      wake();
    };

    // ── Start once the browser is idle, so the text paints first ─────────
    const start = async () => {
      const img = new Image();
      img.decoding = "async";
      img.src = src;
      try {
        await img.decode();
      } catch {
        return;
      }
      if (disposed) return;
      const off = document.createElement("canvas");
      off.width = img.naturalWidth;
      off.height = img.naturalHeight;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return;
      octx.drawImage(img, 0, 0);
      pixels = octx.getImageData(0, 0, off.width, off.height);

      readTheme();
      build();

      if (reduce) {
        finishIntro();
        draw();
        return;
      }

      let seen = false;
      try {
        seen = localStorage.getItem(INTRO_KEY) === "1";
        localStorage.setItem(INTRO_KEY, "1");
      } catch {}
      introMs = seen ? INTRO_REPEAT_MS : INTRO_FIRST_MS;
      mode = "intro";
      introStart = performance.now();
      wake();
    };

    let idleId = 0;
    let timeoutId = 0;
    if ("requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(() => void start(), { timeout: 600 });
    } else {
      timeoutId = globalThis.setTimeout(() => void start(), 120) as unknown as number;
    }

    // ── Observers ────────────────────────────────────────────────────────
    const ro = new ResizeObserver(() => {
      if (!pixels) return;
      build();
      if (mode !== "done") finishIntro();
      draw();
    });
    ro.observe(wrap);

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) wake();
    });
    io.observe(wrap);

    const mo = new MutationObserver(() => {
      readTheme();
      if (pixels && mode === "done") draw();
    });
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      if (idleId) window.cancelIdleCallback(idleId);
      if (timeoutId) window.clearTimeout(timeoutId);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [src]);

  return (
    <div ref={wrapRef} className={`dot-portrait ${className}`} aria-hidden="true">
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
    </div>
  );
}
