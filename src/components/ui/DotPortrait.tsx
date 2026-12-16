"use client";
// src/components/ui/DotPortrait.tsx — the city-light portrait
//
// Draws Tanish as a grid of dots on a 2D canvas. No WebGL, no dependencies.
//
//   Hover  dots are pushed away from the cursor and spring back. The solid
//          silhouette behind them gets a matching soft hole, so the giant
//          name shows through the gap instead of black.
//   Click  (or tap, or Enter on the button) every dot bursts outward, swirls,
//          and flies back to rebuild the same portrait (~1.15s).
//   Intro  the dots switch on like city lights, sweeping up from the bottom.
//          On a first visit (S9, IntroLights) they instead fly out of one
//          amber seed dot and assemble the portrait, face first.
//   Thread one chest dot is the start of the amber thread (src/lib/thread.ts).
//          Its live position is published; once S2 takes it, it is not drawn.
//
// Data: /me/portrait.png is a tiny RGBA "data image" (scripts/make-portrait.py)
// R = dot size by Night, G = dot size by Day, A = cutout mask.
//
// The canvas bleeds well past the figure (sized in JS) so bursting dots are
// never clipped into a box. Reduced motion: one static frame, no intro, no
// hover physics, and the click does nothing visual. The loop sleeps when idle
// or off screen.

import { useEffect, useRef } from "react";
import { thread } from "@/lib/thread";
import { intro as lightsOn } from "@/lib/intro";
import { sound } from "@/lib/sound";

const INTRO_FIRST_MS = 1400;
const INTRO_REPEAT_MS = 600;
const BURST_MS = 1150;
const ASSEMBLE_MS = 1050;
const ASSEMBLE_STAGGER = 0.42;
const STAGGER = 0.25;
const TAU = Math.PI * 2;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

export default function DotPortrait({ src, className = "" }: { src: string; className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const burstRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!wrap || !canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;

    let disposed = false;
    let raf = 0;
    let onScreen = true;

    let pixels: ImageData | null = null;
    let W = 0;
    let H = 0;
    let BX = 0;
    let BY = 0;
    let dpr = 1;
    let step = 7;

    let N = 0;
    let hx = new Float32Array(0); // home
    let hy = new Float32Array(0);
    let nv = new Float32Array(0); // night size 0–1
    let dv = new Float32Array(0); // day size 0–1
    let rr = new Float32Array(0); // radius for the current theme
    let lightDelay = new Float32Array(0);
    let threadIdx = -1;
    let px = new Float32Array(0); // burst position
    let py = new Float32Array(0);
    let cx = new Float32Array(0); // burst control point
    let cy = new Float32Array(0);
    let bDelay = new Float32Array(0);
    let ox = new Float32Array(0); // hover offset + velocity
    let oy = new Float32Array(0);
    let vx = new Float32Array(0);
    let vy = new Float32Array(0);
    let grow = new Float32Array(0); // 0–1 size while assembling

    let color = "#ffb547";
    let bg = "#0b0a0f";
    let day = false;
    let mask: HTMLCanvasElement | null = null;

    let burst: { start: number } | null = null;
    let backing = 1;
    let intro: { start: number; dur: number } | null = null;
    let waiting = true;
    // S9: held invisible until the seed dot bursts, then flown into place.
    let held = false;
    let assemble: { start: number } | null = null;

    const pointer = { x: -1e4, y: -1e4, inside: false };
    let hover = 0;

    const readTheme = () => {
      day = root.dataset.theme === "day";
      const cs = getComputedStyle(root);
      color = cs.getPropertyValue(day ? "--color-chalk" : "--color-signal").trim() || color;
      bg = cs.getPropertyValue("--color-void").trim() || bg;
      for (let i = 0; i < N; i++) rr[i] = (step / 2) * (0.18 + 0.82 * (day ? dv[i] : nv[i]));
      buildMask();
    };

    const buildMask = () => {
      if (!pixels) return;
      const m = mask ?? document.createElement("canvas");
      m.width = pixels.width;
      m.height = pixels.height;
      const mctx = m.getContext("2d");
      if (!mctx) return;
      const a = mctx.createImageData(pixels.width, pixels.height);
      const hex = bg.replace("#", "");
      const rgb =
        hex.length === 6 ? [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) : [11, 10, 15];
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
      const rect = wrap.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      if (!W || !H) return;
      BX = Math.round(W * 0.5);
      BY = Math.round(H * 0.12);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.style.left = `${-BX}px`;
      canvas.style.top = `${-BY}px`;
      canvas.style.width = `${W + 2 * BX}px`;
      canvas.style.height = `${H + 2 * BY}px`;
      canvas.width = Math.round((W + 2 * BX) * dpr);
      canvas.height = Math.round((H + 2 * BY) * dpr);

      // Fewer, larger dots on small screens.
      step = W < 520 ? W / 50 : W / 74;
      const iw = pixels.width;
      const ih = pixels.height;
      const data = pixels.data;
      const pts: number[] = [];
      for (let y = step / 2; y < H; y += step) {
        for (let x = step / 2; x < W; x += step) {
          const u = Math.min(iw - 1, Math.floor((x / W) * iw));
          const v = Math.min(ih - 1, Math.floor((y / H) * ih));
          const i = (v * iw + u) * 4;
          if (data[i + 3] < 128) continue;
          pts.push(x, y, data[i] / 255, data[i + 1] / 255);
        }
      }
      N = pts.length / 4;
      const f = () => new Float32Array(N);
      hx = f(); hy = f(); nv = f(); dv = f(); rr = f(); lightDelay = f();
      px = f(); py = f(); cx = f(); cy = f(); bDelay = f();
      ox = f(); oy = f(); vx = f(); vy = f();
      grow = f().fill(1);
      for (let i = 0; i < N; i++) {
        hx[i] = pts[4 * i];
        hy[i] = pts[4 * i + 1];
        nv[i] = pts[4 * i + 2];
        dv[i] = pts[4 * i + 3];
        px[i] = hx[i];
        py[i] = hy[i];
        // Bottom first, rising, a little random: lights coming on.
        lightDelay[i] = (1 - hy[i] / H) * 0.45 + Math.random() * 0.2;
      }
      // The thread dot: a strong dot nearest the chest.
      threadIdx = -1;
      let best = Infinity;
      const tx = W * 0.5;
      const ty = H * 0.6;
      for (let i = 0; i < N; i++) {
        if (nv[i] < 0.45) continue;
        const d = (hx[i] - tx) ** 2 + (hy[i] - ty) ** 2;
        if (d < best) {
          best = d;
          threadIdx = i;
        }
      }
      burst = null;
      backing = 1;
      readTheme();
    };

    const draw = (lightsT = 1) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W + 2 * BX, H + 2 * BY);
      if (waiting || held) return;
      ctx.translate(BX, BY);

      // 1. silhouette, with a soft hole where the cursor scatters dots
      if (mask && backing > 0.01) {
        ctx.globalAlpha = backing * Math.min(1, lightsT * 2);
        ctx.drawImage(mask, 0, 0, W, H);
        ctx.globalAlpha = 1;
        if (hover > 0.01) {
          const R = W < 520 ? 60 : 90;
          ctx.globalCompositeOperation = "destination-out";
          const g = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, R);
          g.addColorStop(0, `rgba(0,0,0,${hover})`);
          g.addColorStop(0.6, `rgba(0,0,0,${hover * 0.7})`);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.fillRect(pointer.x - R, pointer.y - R, R * 2, R * 2);
          ctx.globalCompositeOperation = "source-over";
        }
      }

      // 2. dots
      ctx.fillStyle = color;
      ctx.beginPath();
      const skip = thread.hidden ? threadIdx : -1;
      for (let i = 0; i < N; i++) {
        if (i === skip) continue;
        let r = rr[i];
        if (lightsT < 1) r *= easeOut(clamp01((lightsT - lightDelay[i]) / 0.35));
        if (grow[i] < 1) r *= 0.45 + 0.55 * grow[i];
        if (r < 0.35) continue;
        const x = px[i] + ox[i];
        const y = py[i] + oy[i];
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, TAU);
      }
      ctx.fill();
    };

    const frame = (now: number) => {
      raf = 0;
      if (disposed || waiting) return;
      let busy = false;

      let lightsT = 1;
      if (intro) {
        lightsT = clamp01((now - intro.start) / intro.dur);
        if (lightsT >= 1) intro = null;
        busy = true;
      }

      // Assemble (S9): seed point → curved control point → home.
      if (assemble) {
        const T = clamp01((now - assemble.start) / ASSEMBLE_MS);
        const span = 1 - ASSEMBLE_STAGGER;
        for (let i = 0; i < N; i++) {
          const lt = easeInOut(clamp01((T - bDelay[i]) / span));
          const a = 1 - lt;
          px[i] = a * a * cx[i] + 2 * a * lt * ox0[i] + lt * lt * hx[i];
          py[i] = a * a * cy[i] + 2 * a * lt * oy0[i] + lt * lt * hy[i];
          grow[i] = lt;
        }
        backing = easeInOut(clamp01((T - 0.55) / 0.45));
        if (T >= 1) finishAssemble();
        busy = true;
      }

      // Burst: home → far control point → home, as one quadratic curve.
      if (burst) {
        const T = clamp01((now - burst.start) / BURST_MS);
        const span = 1 - STAGGER;
        for (let i = 0; i < N; i++) {
          const lt = easeInOut(clamp01((T - bDelay[i]) / span));
          const a = 1 - lt;
          px[i] = (a * a + lt * lt) * hx[i] + 2 * a * lt * cx[i];
          py[i] = (a * a + lt * lt) * hy[i] + 2 * a * lt * cy[i];
        }
        // The silhouette steps aside while the dots are away.
        backing = 1 - 0.95 * Math.sin(Math.PI * easeInOut(T));
        if (T >= 1) {
          burst = null;
          backing = 1;
          px.set(hx);
          py.set(hy);
        }
        busy = true;
      }

      const want = !reduce && pointer.inside && !burst ? 1 : 0;
      hover += (want - hover) * 0.18;
      if (Math.abs(hover) > 0.002) busy = true;
      else hover = 0;

      const R = W < 520 ? 60 : 90;
      let energy = 0;
      for (let i = 0; i < N; i++) {
        let ax = -ox[i] * 0.06;
        let ay = -oy[i] * 0.06;
        if (want) {
          const dx = px[i] + ox[i] - pointer.x;
          const dy = py[i] + oy[i] - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < R * R) {
            const d = Math.sqrt(d2) || 1;
            const fo = (1 - d / R) ** 2 * 3.2;
            ax += (dx / d) * fo;
            ay += (dy / d) * fo;
          }
        }
        vx[i] = (vx[i] + ax) * 0.82;
        vy[i] = (vy[i] + ay) * 0.82;
        ox[i] += vx[i];
        oy[i] += vy[i];
        energy += Math.abs(vx[i]) + Math.abs(vy[i]) + Math.abs(ox[i]) + Math.abs(oy[i]);
      }
      if (want || energy > N * 0.02) busy = true;

      draw(lightsT);
      if (busy) wake();
    };

    // Seed (cx, cy) and curve control (ox0, oy0) per dot for the assembly.
    let ox0 = new Float32Array(0);
    let oy0 = new Float32Array(0);
    function finishAssemble() {
      assemble = null;
      held = false;
      backing = 1;
      grow.fill(1);
      px.set(hx);
      py.set(hy);
    }
    const onIntroBurst = (e: Event) => {
      if (waiting || reduce) return;
      const { x, y } = (e as CustomEvent<{ x: number; y: number }>).detail;
      const r = wrap.getBoundingClientRect();
      const sx = x - r.left;
      const sy = y - r.top;
      ox0 = new Float32Array(N);
      oy0 = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        cx[i] = sx;
        cy[i] = sy;
        // Control point: out past the midpoint and swung sideways, so each
        // dot arcs in rather than sliding along a straight line.
        const mx = (sx + hx[i]) / 2;
        const my = (sy + hy[i]) / 2;
        const dx = hx[i] - sx;
        const dy = hy[i] - sy;
        const swing = (Math.random() - 0.5) * 1.1;
        ox0[i] = mx - dy * swing + (Math.random() - 0.5) * W * 0.25;
        oy0[i] = my + dx * swing - H * (0.05 + Math.random() * 0.15);
        // Face first: top of the figure lands before the shoulders.
        bDelay[i] = (hy[i] / H) * 0.3 + Math.random() * 0.12;
        px[i] = sx;
        py[i] = sy;
        grow[i] = 0;
      }
      backing = 0;
      held = false;
      assemble = { start: performance.now() };
      sound.shimmer((ASSEMBLE_MS * 0.9) / 1000);
      wake();
    };
    const onIntroSkip = () => {
      if (waiting) return;
      finishAssemble();
      draw();
    };
    window.addEventListener("tj:intro-burst", onIntroBurst);
    window.addEventListener("tj:intro-skip", onIntroSkip);

    function wake() {
      if (!raf && onScreen && !disposed) raf = requestAnimationFrame(frame);
    }

    burstRef.current = () => {
      if (waiting || burst || intro || assemble || held || reduce) return;
      const ccx = W / 2;
      const ccy = H * 0.45;
      for (let i = 0; i < N; i++) {
        let dx = hx[i] - ccx;
        let dy = hy[i] - ccy;
        const d = Math.hypot(dx, dy) || 1;
        dx /= d;
        dy /= d;
        const out = W * (0.25 + Math.random() * 0.55);
        const swirl = (Math.random() - 0.5) * W * 0.5;
        cx[i] = hx[i] + dx * out - dy * swirl;
        cy[i] = hy[i] + dy * out + dx * swirl;
        bDelay[i] = Math.random() * STAGGER;
      }
      burst = { start: performance.now() };
      sound.shimmer((BURST_MS * 0.85) / 1000);
      wake();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reduce) return;
      const r = wrap.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      const inBox = pointer.x > -40 && pointer.y > -40 && pointer.x < W + 40 && pointer.y < H + 40;
      if (inBox || inBox !== pointer.inside) {
        pointer.inside = inBox;
        wake();
      }
    };
    const onLeave = () => {
      pointer.inside = false;
      wake();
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

      build();
      waiting = false;
      if (reduce) {
        draw();
        return;
      }
      if (lightsOn.playing()) {
        // First visit: stay dark until IntroLights bursts the seed dot.
        held = true;
        draw();
        lightsOn.markReady();
        return;
      }
      let seen = false;
      try {
        seen = sessionStorage.getItem("tj-lights") === "1";
        sessionStorage.setItem("tj-lights", "1");
      } catch {}
      intro = { start: performance.now(), dur: seen ? INTRO_REPEAT_MS : INTRO_FIRST_MS };
      wake();
    };

    let idleId = 0;
    let timeoutId = 0;
    if ("requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(() => void start(), { timeout: 600 });
    } else {
      timeoutId = globalThis.setTimeout(() => void start(), 120) as unknown as number;
    }

    const ro = new ResizeObserver(() => {
      if (!pixels) return;
      build();
      intro = null;
      if (assemble) finishAssemble();
      draw();
    });
    ro.observe(wrap);

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) wake();
    });
    io.observe(wrap);

    const mo = new MutationObserver(() => {
      if (!pixels) return;
      readTheme();
      draw();
    });
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

    thread.setAnchor(() => {
      if (waiting || threadIdx < 0) return null;
      const r = wrap.getBoundingClientRect();
      return {
        x: r.left + px[threadIdx] + ox[threadIdx],
        y: r.top + py[threadIdx] + oy[threadIdx],
        r: rr[threadIdx],
      };
    });
    const unsubThread = thread.subscribe(() => {
      if (!waiting && !raf) draw();
    });

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      if (idleId) window.cancelIdleCallback(idleId);
      if (timeoutId) window.clearTimeout(timeoutId);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      burstRef.current = () => undefined;
      window.removeEventListener("tj:intro-burst", onIntroBurst);
      window.removeEventListener("tj:intro-skip", onIntroSkip);
      thread.setAnchor(null);
      unsubThread();
    };
  }, [src]);

  return (
    <div ref={wrapRef} className={`dot-portrait ${className}`}>
      <canvas ref={canvasRef} aria-hidden="true" className="dot-portrait-canvas" />
      <button
        type="button"
        className="dot-portrait-hit"
        aria-label="Scatter the portrait"
        onClick={() => burstRef.current()}
      />
    </div>
  );
}
