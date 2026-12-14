"use client";
// src/components/ui/DotPortrait.tsx — the city-light portrait, with scenes
//
// One field of dots, five scenes. Click (or tap, or Enter on the button) and
// the dots burst outward, swirl, and land in the next scene:
//
//   portrait  amber dots sized by brightness (ink dots by Day)
//   photo     the dots swell into colour tiles that resolve into the real
//             photo, like a mosaic coming into focus
//   code      </>    — full-stack
//   brain            — AI / ML
//   globe            — working worldwide
//   ...then back to the portrait.
//
// Hover: dots are pushed away from the cursor and spring back (every dot
// scene). In the portrait scene the solid silhouette behind the dots gets a
// matching soft hole, so the giant name shows through the gap, not black.
//
// Data: /me/portrait.png is a tiny RGBA "data image" (scripts/make-portrait.py)
// R = dot size by Night, G = dot size by Day, A = cutout. /me/photo.webp is
// the same crop in colour. Icon shapes are lucide's (ISC), drawn to an
// offscreen canvas and sampled on the dot grid.
//
// The canvas bleeds well past the figure, so flying dots are never clipped
// into a box. Reduced motion: scenes swap instantly, no hover physics, no
// lights-on intro. The rAF loop sleeps whenever nothing is moving.

import { useEffect, useRef, useState } from "react";

const SCENES = ["portrait", "photo", "code", "brain", "globe"] as const;
type Scene = (typeof SCENES)[number];
type IconScene = Exclude<Scene, "portrait" | "photo">;

const SCENE_LABEL: Record<Scene, string> = {
  portrait: "Dot portrait",
  photo: "Real photo",
  code: "Code brackets",
  brain: "Brain",
  globe: "Globe",
};

// lucide icon geometry, 24×24 viewBox, stroke-based (lucide-react 1.7, ISC).
const ICONS: Record<IconScene, string[]> = {
  code: ["m18 16 4-4-4-4", "m6 8-4 4 4 4", "m14.5 4-5 16"],
  brain: [
    "M12 18V5",
    "M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4",
    "M17.598 6.5A3 3 0 1 0 12 5a3 3 0 1 0-5.598 1.5",
    "M17.997 5.125a4 4 0 0 1 2.526 5.77",
    "M18 18a4 4 0 0 0 2-7.464",
    "M19.967 17.483A4 4 0 1 1 12 18a4 4 0 1 1-7.967-.517",
    "M6 18a4 4 0 0 1-2-7.464",
    "M6.003 5.125a4 4 0 0 0-2.526 5.77",
  ],
  globe: [
    "M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0",
    "M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20",
    "M2 12h20",
  ],
};

const INTRO_FIRST_MS = 1400;
const INTRO_REPEAT_MS = 600;
const MORPH_MS = 1150;
const STAGGER = 0.25; // share of the morph used to stagger dot starts
const TAU = Math.PI * 2;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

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
  const nextRef = useRef<() => Scene | null>(() => null);
  const [label, setLabel] = useState("");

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

    // ── Geometry ─────────────────────────────────────────────────────────
    let pixels: ImageData | null = null;
    let W = 0; // portrait box
    let H = 0;
    let BX = 0; // bleed around it
    let BY = 0;
    let dpr = 1;
    let step = 7;

    // ── Per-dot state (struct of arrays) ─────────────────────────────────
    let N = 0;
    let hx = new Float32Array(0); // portrait home
    let hy = new Float32Array(0);
    let rPortrait = new Float32Array(0); // portrait radius for the current theme
    let nv = new Float32Array(0); // night size 0–1
    let dv = new Float32Array(0); // day size 0–1
    let lightDelay = new Float32Array(0); // lights-on stagger
    let bx = new Float32Array(0); // base position (scene, animated)
    let by = new Float32Array(0);
    let rc = new Float32Array(0); // current radius
    let sx = new Float32Array(0); // morph start / control / target
    let sy = new Float32Array(0);
    let cx = new Float32Array(0);
    let cy = new Float32Array(0);
    let tx = new Float32Array(0);
    let ty = new Float32Array(0);
    let r0 = new Float32Array(0);
    let r1 = new Float32Array(0);
    let mDelay = new Float32Array(0);
    let ox = new Float32Array(0); // hover offset + velocity
    let oy = new Float32Array(0);
    let vx = new Float32Array(0);
    let vy = new Float32Array(0);

    // ── Look ─────────────────────────────────────────────────────────────
    let color = "#ffb547";
    let bg = "#0b0a0f";
    let day = false;
    let mask: HTMLCanvasElement | null = null;
    let photoImg: HTMLImageElement | null = null;

    // ── Scene + morph ────────────────────────────────────────────────────
    let sceneIdx = 0;
    let morph: { start: number; dur: number; mix0: number; mix1: number; back0: number; back1: number } | null = null;
    let mix = 0; // photo layer amount
    let backing = 1; // silhouette amount

    // ── Intro (lights on) ────────────────────────────────────────────────
    let intro: { start: number; dur: number } | null = null;
    let waiting = true; // nothing drawn until data is ready

    // ── Pointer ──────────────────────────────────────────────────────────
    const pointer = { x: -1e4, y: -1e4, inside: false };
    let hover = 0; // eased 0–1, drives the silhouette hole

    const scene = () => SCENES[sceneIdx];

    const readTheme = () => {
      day = root.dataset.theme === "day";
      const cs = getComputedStyle(root);
      color = cs.getPropertyValue(day ? "--color-chalk" : "--color-signal").trim() || color;
      bg = cs.getPropertyValue("--color-void").trim() || bg;
      for (let i = 0; i < N; i++) {
        rPortrait[i] = (step / 2) * (0.18 + 0.82 * (day ? dv[i] : nv[i]));
      }
      if (scene() === "portrait" && !morph) rc.set(rPortrait);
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

    // Grid points (portrait-box coordinates) that fall inside an icon.
    const iconCache = new Map<IconScene, Float32Array>();
    const iconPoints = (name: IconScene) => {
      const cached = iconCache.get(name);
      if (cached) return cached;
      const off = document.createElement("canvas");
      off.width = Math.ceil(W);
      off.height = Math.ceil(H);
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return new Float32Array(0);
      const s = Math.min(W * 0.92, H * 0.6);
      octx.setTransform(s / 24, 0, 0, s / 24, W / 2 - s / 2, H * 0.42 - s / 2);
      octx.lineWidth = 1.9;
      octx.lineCap = "round";
      octx.lineJoin = "round";
      octx.strokeStyle = "#000";
      for (const d of ICONS[name]) octx.stroke(new Path2D(d));
      const img = octx.getImageData(0, 0, off.width, off.height).data;
      const pts: number[] = [];
      for (let y = step / 2; y < H; y += step) {
        for (let x = step / 2; x < W; x += step) {
          const i = (Math.floor(y) * off.width + Math.floor(x)) * 4 + 3;
          if (img[i] > 128) pts.push(x, y);
        }
      }
      // Shuffle point pairs so dots travel to random spots: a proper swirl.
      for (let i = pts.length / 2 - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pts[2 * i], pts[2 * j]] = [pts[2 * j], pts[2 * i]];
        [pts[2 * i + 1], pts[2 * j + 1]] = [pts[2 * j + 1], pts[2 * i + 1]];
      }
      const out = new Float32Array(pts);
      iconCache.set(name, out);
      return out;
    };

    /** Fill tx/ty/r1 with the target layout of a scene; returns photo mix. */
    const setTargets = (sc: Scene) => {
      if (sc === "portrait" || sc === "photo") {
        tx.set(hx);
        ty.set(hy);
        if (sc === "portrait") r1.set(rPortrait);
        else r1.fill(step * 0.76); // overlapping tiles cover the figure
        return sc === "photo" ? 1 : 0;
      }
      const pts = iconPoints(sc);
      const M = pts.length / 2 || 1;
      const rShape = step * 0.42;
      for (let i = 0; i < N; i++) {
        const k = i % M;
        tx[i] = pts[2 * k] ?? W / 2;
        ty[i] = pts[2 * k + 1] ?? H / 2;
        r1[i] = i < M ? rShape : 0; // spare dots fold away into the shape
      }
      return 0;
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

      step = W < 520 ? W / 50 : W / 74;
      const iw = pixels.width;
      const ih = pixels.height;
      const px = pixels.data;
      const pts: number[] = [];
      for (let y = step / 2; y < H; y += step) {
        for (let x = step / 2; x < W; x += step) {
          const u = Math.min(iw - 1, Math.floor((x / W) * iw));
          const v = Math.min(ih - 1, Math.floor((y / H) * ih));
          const i = (v * iw + u) * 4;
          if (px[i + 3] < 128) continue;
          pts.push(x, y, px[i] / 255, px[i + 1] / 255);
        }
      }
      N = pts.length / 4;
      const f = () => new Float32Array(N);
      hx = f(); hy = f(); nv = f(); dv = f(); rPortrait = f(); lightDelay = f();
      bx = f(); by = f(); rc = f(); sx = f(); sy = f(); cx = f(); cy = f();
      tx = f(); ty = f(); r0 = f(); r1 = f(); mDelay = f();
      ox = f(); oy = f(); vx = f(); vy = f();
      for (let i = 0; i < N; i++) {
        hx[i] = pts[4 * i];
        hy[i] = pts[4 * i + 1];
        nv[i] = pts[4 * i + 2];
        dv[i] = pts[4 * i + 3];
        // Bottom first, rising, a little random: lights coming on.
        lightDelay[i] = (1 - hy[i] / H) * 0.45 + Math.random() * 0.2;
      }
      iconCache.clear();
      morph = null;
      readTheme();
      // Snap to the current scene, no animation.
      mix = setTargets(scene());
      backing = scene() === "portrait" ? 1 : 0;
      bx.set(tx);
      by.set(ty);
      rc.set(r1);
    };

    // ── Drawing ──────────────────────────────────────────────────────────
    const dotsPath = (lightsT: number) => {
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        let r = rc[i];
        if (lightsT < 1) r *= easeOut(clamp01((lightsT - lightDelay[i]) / 0.35));
        if (r < 0.35) continue;
        const x = bx[i] + ox[i];
        const y = by[i] + oy[i];
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, TAU);
      }
    };

    const draw = (lightsT = 1) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W + 2 * BX, H + 2 * BY);
      if (waiting) return;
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
      if (mix < 0.999) {
        ctx.globalAlpha = 1 - mix;
        ctx.fillStyle = color;
        dotsPath(lightsT);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // 3. photo through the dots (mosaic), then the clean photo on top
      if (mix > 0.001 && photoImg) {
        ctx.save();
        dotsPath(1);
        ctx.clip();
        ctx.globalAlpha = mix;
        ctx.drawImage(photoImg, 0, 0, W, H);
        ctx.restore();
        const resolve = clamp01((mix - 0.85) / 0.15);
        if (resolve > 0) {
          ctx.globalAlpha = resolve;
          ctx.drawImage(photoImg, 0, 0, W, H);
          ctx.globalAlpha = 1;
        }
      }
    };

    // ── Loop ─────────────────────────────────────────────────────────────
    const frame = (now: number) => {
      raf = 0;
      if (disposed || waiting) return;
      let busy = false;

      let lightsT = 1;
      if (intro) {
        lightsT = clamp01((now - intro.start) / intro.dur);
        if (lightsT >= 1) {
          intro = null;
          wrap.dataset.loaded = "true";
        }
        busy = true;
      }

      if (morph) {
        const T = morph.dur ? clamp01((now - morph.start) / morph.dur) : 1;
        const span = 1 - STAGGER;
        for (let i = 0; i < N; i++) {
          const lt = easeInOut(clamp01((T - mDelay[i]) / span));
          const a = 1 - lt;
          bx[i] = a * a * sx[i] + 2 * a * lt * cx[i] + lt * lt * tx[i];
          by[i] = a * a * sy[i] + 2 * a * lt * cy[i] + lt * lt * ty[i];
          rc[i] = r0[i] + (r1[i] - r0[i]) * lt;
        }
        const e = easeInOut(T);
        mix = morph.mix0 + (morph.mix1 - morph.mix0) * e;
        backing = morph.back0 + (morph.back1 - morph.back0) * e;
        if (T >= 1) morph = null;
        busy = true;
      }

      // Hover scatter (not on the photo: you don't scatter a photograph).
      const canScatter = !reduce && scene() !== "photo";
      const want = canScatter && pointer.inside ? 1 : 0;
      hover += (want * (scene() === "portrait" ? 1 : 0) - hover) * 0.18;
      if (Math.abs(hover) > 0.002) busy = true;
      else hover = 0;

      const R = W < 520 ? 60 : 90;
      let energy = 0;
      for (let i = 0; i < N; i++) {
        let ax = -ox[i] * 0.06;
        let ay = -oy[i] * 0.06;
        if (want) {
          const dx = bx[i] + ox[i] - pointer.x;
          const dy = by[i] + oy[i] - pointer.y;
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

    function wake() {
      if (!raf && onScreen && !disposed) raf = requestAnimationFrame(frame);
    }

    // ── Scenes ───────────────────────────────────────────────────────────
    const goTo = (idx: number) => {
      sceneIdx = idx;
      const sc = scene();
      sx.set(bx);
      sy.set(by);
      r0.set(rc);
      const mix1 = setTargets(sc);
      // Burst: each dot swings out from the figure's centre on its way.
      const ccx = W / 2;
      const ccy = H * 0.45;
      for (let i = 0; i < N; i++) {
        const mx = (sx[i] + tx[i]) / 2;
        const my = (sy[i] + ty[i]) / 2;
        let dx = mx - ccx;
        let dy = my - ccy;
        const d = Math.hypot(dx, dy) || 1;
        dx /= d;
        dy /= d;
        const burst = W * (0.18 + Math.random() * 0.4);
        const swirl = (Math.random() - 0.5) * W * 0.3;
        cx[i] = mx + dx * burst - dy * swirl;
        cy[i] = my + dy * burst + dx * swirl;
        mDelay[i] = Math.random() * STAGGER;
      }
      morph = {
        start: performance.now(),
        dur: reduce ? 0 : MORPH_MS,
        mix0: mix,
        mix1,
        back0: backing,
        back1: sc === "portrait" ? 1 : 0,
      };
      wake();
      return sc;
    };

    nextRef.current = () => {
      if (waiting || morph || intro) return null;
      let idx = (sceneIdx + 1) % SCENES.length;
      if (SCENES[idx] === "photo" && !photoImg) idx = (idx + 1) % SCENES.length;
      return goTo(idx);
    };

    // ── Input ────────────────────────────────────────────────────────────
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reduce) return;
      const r = wrap.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      const inBox = pointer.x > -40 && pointer.y > -40 && pointer.x < W + 40 && pointer.y < H + 40;
      if (inBox !== pointer.inside || inBox) {
        pointer.inside = inBox;
        wake();
      }
    };
    const onLeave = () => {
      pointer.inside = false;
      wake();
    };

    // ── Start once the browser is idle, so the text paints first ─────────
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

      build();
      waiting = false;
      loadPhoto();

      if (reduce) {
        wrap.dataset.loaded = "true";
        draw();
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

    // ── Observers ────────────────────────────────────────────────────────
    const ro = new ResizeObserver(() => {
      if (!pixels) return;
      build();
      intro = null;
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
      if (morph && scene() === "portrait") r1.set(rPortrait);
      draw();
    });
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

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
      nextRef.current = () => null;
    };
  }, [src, photo]);

  return (
    <div ref={wrapRef} className={`dot-portrait ${className}`}>
      <canvas ref={canvasRef} aria-hidden="true" className="dot-portrait-canvas" />
      <button
        type="button"
        className="dot-portrait-hit"
        aria-label="Morph the portrait into the next shape"
        onClick={() => {
          const s = nextRef.current();
          if (s) setLabel(SCENE_LABEL[s]);
        }}
      />
      <span aria-hidden="true" className="dot-portrait-hint eyebrow">
        click me
      </span>
      <span className="sr-only" aria-live="polite">
        {label}
      </span>
    </div>
  );
}
