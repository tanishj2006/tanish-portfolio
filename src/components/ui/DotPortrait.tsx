"use client";
// src/components/ui/DotPortrait.tsx — the city-light portrait
//
// Draws Tanish as a grid of dots on a 2D canvas. No WebGL, no dependencies.
//
// Data: /me/portrait.png is a tiny RGBA "data image" made by
// scripts/make-portrait.py. R = dot size by Night, G = dot size by Day,
// A = cutout mask. /me/photo.webp is the same crop in real colour. The
// container's CSS aspect ratio matches both, so coordinates map 1:1.
//
// Layers, back to front:
//   1. silhouette in the page colour (the giant name passes behind him)
//   2. the dots
//   3. the lens: under the cursor the dots fade out and the real photo shows
//      through a soft-edged circle. Touch: a tap opens it for ~1.4s.
//
// Intro: the dots switch on like city lights, sweeping up from the bottom.
// If the signature intro is playing, they wait for 'tj:intro-done' and do the
// long version (1.4s); otherwise a quick 0.6s.
// Reduced motion: one static frame, no lens, no intro.
// Cost: starts when the browser is idle, DPR capped at 1.5, and the rAF loop
// sleeps whenever nothing is changing or the portrait is off screen.

import { useEffect, useRef } from "react";

type Dot = { x: number; y: number; delay: number; n: number; d: number };

const INTRO_FIRST_MS = 1400;
const INTRO_REPEAT_MS = 600;
const TAU = Math.PI * 2;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

export default function DotPortrait({
  src,
  photo,
  className = "",
}: {
  src: string;
  photo: string;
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
    let dpr = 1;
    let step = 7;
    let color = "#ffb547";
    let bg = "#0b0a0f";
    let day = false;
    let onScreen = true;
    let mask: HTMLCanvasElement | null = null;
    let photoImg: HTMLImageElement | null = null;
    const lensCanvas = document.createElement("canvas");
    const lctx = lensCanvas.getContext("2d");

    let mode: "wait" | "intro" | "done" = "wait";
    let introStart = 0;
    let introMs = INTRO_REPEAT_MS;

    // Lens: target follows the pointer, state eases toward it.
    const target = { x: 0, y: 0, on: 0 };
    const lens = { x: 0, y: 0, amt: 0 };
    let touchTimer = 0;

    const lensRadius = () => (W < 520 ? 72 : 112);

    const readTheme = () => {
      day = root.dataset.theme === "day";
      const cs = getComputedStyle(root);
      color = cs.getPropertyValue(day ? "--color-chalk" : "--color-signal").trim() || color;
      bg = cs.getPropertyValue("--color-void").trim() || bg;
      buildMask();
    };

    // Silhouette in the page colour, from the data image's alpha, drawn scaled
    // with smoothing so its edge is soft rather than stepped.
    const buildMask = () => {
      if (!pixels) return;
      const m = mask ?? document.createElement("canvas");
      m.width = pixels.width;
      m.height = pixels.height;
      const mctx = m.getContext("2d");
      if (!mctx) return;
      const a = mctx.createImageData(pixels.width, pixels.height);
      const hex = bg.replace("#", "");
      const rgb = hex.length === 6
        ? [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))
        : [11, 10, 15];
      for (let i = 0; i < a.data.length; i += 4) {
        a.data[i] = rgb[0];
        a.data[i + 1] = rgb[1];
        a.data[i + 2] = rgb[2];
        a.data[i + 3] = pixels.data[i + 3];
      }
      mctx.putImageData(a, 0, 0);
      mask = m;
    };

    const build = () => {
      if (!pixels) return;
      const r = wrap.getBoundingClientRect();
      W = r.width;
      H = r.height;
      if (!W || !H) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const lr = lensRadius();
      lensCanvas.width = Math.ceil(lr * 2 * dpr);
      lensCanvas.height = Math.ceil(lr * 2 * dpr);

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
            x,
            y,
            // Bottom first, rising, a little random: lights coming on.
            delay: (1 - y / H) * 0.45 + Math.random() * 0.2,
            n: px[i] / 255,
            d: px[i + 1] / 255,
          });
        }
      }
      dots = next;
    };

    /** Is (x, y) on the figure (with a little tolerance)? */
    const onFigure = (x: number, y: number) => {
      if (!pixels || x < 0 || y < 0 || x >= W || y >= H) return false;
      const u = Math.floor((x / W) * pixels.width);
      const v = Math.floor((y / H) * pixels.height);
      return pixels.data[(v * pixels.width + u) * 4 + 3] > 64;
    };

    const drawLens = (R: number) => {
      if (!lctx || !photoImg) return;
      const size = lensCanvas.width / dpr;
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lctx.globalCompositeOperation = "source-over";
      lctx.clearRect(0, 0, size, size);
      // Whole photo, offset so the lens window lines up with the portrait.
      lctx.drawImage(photoImg, -(lens.x - size / 2), -(lens.y - size / 2), W, H);
      lctx.globalCompositeOperation = "destination-in";
      const g = lctx.createRadialGradient(size / 2, size / 2, R * 0.45, size / 2, size / 2, R);
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      lctx.fillStyle = g;
      lctx.fillRect(0, 0, size, size);
      ctx.globalAlpha = lens.amt;
      ctx.drawImage(lensCanvas, lens.x - size / 2, lens.y - size / 2, size, size);
      ctx.globalAlpha = 1;
    };

    const draw = (T = 1) => {
      ctx.clearRect(0, 0, W, H);
      if (mode === "wait") return;

      if (mask) {
        ctx.globalAlpha = Math.min(1, T * 2);
        ctx.drawImage(mask, 0, 0, W, H);
        ctx.globalAlpha = 1;
      }

      const R = lensRadius() * (0.7 + 0.3 * lens.amt);
      const useLens = lens.amt > 0.01 && !!photoImg;
      ctx.fillStyle = color;
      ctx.beginPath();
      const half = step / 2;
      for (const p of dots) {
        let k = T >= 1 ? 1 : easeOut(clamp01((T - p.delay) / 0.35));
        if (useLens) {
          const dist = Math.hypot(p.x - lens.x, p.y - lens.y);
          k *= 1 - lens.amt * (1 - smooth(R * 0.55, R * 1.1, dist));
        }
        const r = half * (0.18 + 0.82 * (day ? p.d : p.n)) * k;
        if (r < 0.35) continue;
        ctx.moveTo(p.x + r, p.y);
        ctx.arc(p.x, p.y, r, 0, TAU);
      }
      ctx.fill();

      if (useLens) drawLens(R);
    };

    const frame = (now: number) => {
      raf = 0;
      if (disposed) return;

      if (mode === "intro") {
        const T = clamp01((now - introStart) / introMs);
        draw(T);
        if (T >= 1) {
          mode = "done";
          wrap.dataset.loaded = "true";
        }
        wake();
        return;
      }
      if (mode !== "done") return;

      lens.x += (target.x - lens.x) * 0.25;
      lens.y += (target.y - lens.y) * 0.25;
      lens.amt += (target.on - lens.amt) * 0.14;
      draw();
      const moving =
        Math.abs(target.on - lens.amt) > 0.003 ||
        (lens.amt > 0.01 &&
          (Math.abs(target.x - lens.x) > 0.2 || Math.abs(target.y - lens.y) > 0.2));
      if (moving) wake();
      else if (target.on === 0) lens.amt = 0;
    };

    function wake() {
      if (!raf && onScreen && !disposed) raf = requestAnimationFrame(frame);
    }

    // ── Input ────────────────────────────────────────────────────────────
    const toLocal = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reduce || mode !== "done") return;
      const p = toLocal(e);
      const on = onFigure(p.x, p.y) ? 1 : 0;
      if (on && lens.amt < 0.02) {
        lens.x = p.x;
        lens.y = p.y;
      }
      target.x = p.x;
      target.y = p.y;
      if (on || target.on) {
        target.on = on;
        wake();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || reduce || mode !== "done") return;
      const p = toLocal(e);
      if (!onFigure(p.x, p.y)) return;
      lens.x = target.x = p.x;
      lens.y = target.y = p.y;
      target.on = 1;
      window.clearTimeout(touchTimer);
      touchTimer = window.setTimeout(() => {
        target.on = 0;
        wake();
      }, 1400);
      wake();
    };

    // ── Start once the browser is idle, so the text paints first ─────────
    const begin = (first: boolean) => {
      if (disposed) return;
      introMs = first ? INTRO_FIRST_MS : INTRO_REPEAT_MS;
      mode = "intro";
      introStart = performance.now();
      wake();
    };

    const loadPhoto = () => {
      const img = new Image();
      img.decoding = "async";
      img.src = photo;
      img
        .decode()
        .then(() => {
          if (!disposed) photoImg = img;
        })
        .catch(() => undefined);
    };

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
        mode = "done";
        wrap.dataset.loaded = "true";
        draw();
        return;
      }

      loadPhoto();
      const intro = root.dataset.intro;
      if (intro === "play") {
        window.addEventListener("tj:intro-done", () => begin(true), { once: true });
      } else {
        begin(intro === "lifting" || intro === "done");
      }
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
      if (mode === "intro") mode = "done";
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
      window.clearTimeout(touchTimer);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [src, photo]);

  return (
    <div ref={wrapRef} className={`dot-portrait ${className}`} aria-hidden="true">
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
    </div>
  );
}
