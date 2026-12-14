"use client";
// src/components/ui/DotPortrait.tsx — the city-light portrait, with scenes
//
// One field of dots, three scenes. Click (or tap, or Enter on the button) and
// the dots burst outward, swirl, and land in the next scene:
//
//   portrait  amber dots sized by brightness (ink dots by Day)
//   code      a solid, extruded </> in the site's mono face, gently turning
//   globe     a dotted 3D globe (latitude + longitude lines), slowly spinning
//   ...then back to the portrait.
//
// The 3D scenes are real 3D: points are rotated, perspective-projected, and
// sized + dimmed by depth every frame.
//
// Hover: dots are pushed away from the cursor and spring back (every scene).
// In the portrait the solid silhouette behind the dots gets a matching soft
// hole, so the giant name shows through the gap instead of black.
//
// Data: /me/portrait.png is a tiny RGBA "data image" (scripts/make-portrait.py)
// R = dot size by Night, G = dot size by Day, A = cutout mask.
//
// The canvas bleeds well past the figure (sized in JS), so flying dots are
// never clipped into a box. Reduced motion: scenes swap instantly, nothing
// spins, no hover physics, no lights-on intro. The loop sleeps when idle or
// off screen.

import { useEffect, useRef, useState } from "react";

const SCENES = ["portrait", "code", "globe"] as const;
type Scene = (typeof SCENES)[number];

const SCENE_LABEL: Record<Scene, string> = {
  portrait: "Dot portrait",
  code: "Code brackets",
  globe: "Globe",
};

const INTRO_FIRST_MS = 1400;
const INTRO_REPEAT_MS = 600;
const MORPH_MS = 1150;
const STAGGER = 0.25;
const TAU = Math.PI * 2;
const ALPHA_LEVELS = [0.32, 0.55, 0.78, 1];

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

type Model = { x: Float32Array; y: Float32Array; z: Float32Array; r: Float32Array; M: number };

export default function DotPortrait({ src, className = "" }: { src: string; className?: string }) {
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
    let W = 0;
    let H = 0;
    let BX = 0;
    let BY = 0;
    let dpr = 1;
    let step = 7;

    // ── Per-dot state ────────────────────────────────────────────────────
    let N = 0;
    let hx = new Float32Array(0);
    let hy = new Float32Array(0);
    let nv = new Float32Array(0);
    let dv = new Float32Array(0);
    let rPortrait = new Float32Array(0);
    let lightDelay = new Float32Array(0);
    let bx = new Float32Array(0); // current base position
    let by = new Float32Array(0);
    let rc = new Float32Array(0); // current radius
    let ac = new Float32Array(0); // current alpha
    let sx = new Float32Array(0); // morph: start, control, target
    let sy = new Float32Array(0);
    let cx = new Float32Array(0);
    let cy = new Float32Array(0);
    let tx = new Float32Array(0);
    let ty = new Float32Array(0);
    let r0 = new Float32Array(0);
    let r1 = new Float32Array(0);
    let a0 = new Float32Array(0);
    let a1 = new Float32Array(0);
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

    // ── Scene state ──────────────────────────────────────────────────────
    let sceneIdx = 0;
    let morph: { start: number; dur: number; back0: number; back1: number } | null = null;
    let backing = 1;
    let intro: { start: number; dur: number } | null = null;
    let waiting = true;
    const models = new Map<Exclude<Scene, "portrait">, Model>();

    const pointer = { x: -1e4, y: -1e4, inside: false };
    let hover = 0;

    const scene = () => SCENES[sceneIdx];
    const is3D = (s: Scene) => s !== "portrait";

    const readTheme = () => {
      day = root.dataset.theme === "day";
      const cs = getComputedStyle(root);
      color = cs.getPropertyValue(day ? "--color-chalk" : "--color-signal").trim() || color;
      bg = cs.getPropertyValue("--color-void").trim() || bg;
      for (let i = 0; i < N; i++) {
        rPortrait[i] = (step / 2) * (0.18 + 0.82 * (day ? dv[i] : nv[i]));
      }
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

    // ── 3D models (centred on the origin, in px) ─────────────────────────
    const shuffleModel = (pts: number[]): Model => {
      const M = pts.length / 4;
      for (let i = M - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        for (let k = 0; k < 4; k++) {
          const t = pts[4 * i + k];
          pts[4 * i + k] = pts[4 * j + k];
          pts[4 * j + k] = t;
        }
      }
      const m: Model = {
        x: new Float32Array(M), y: new Float32Array(M), z: new Float32Array(M), r: new Float32Array(M), M,
      };
      for (let i = 0; i < M; i++) {
        m.x[i] = pts[4 * i];
        m.y[i] = pts[4 * i + 1];
        m.z[i] = pts[4 * i + 2];
        m.r[i] = pts[4 * i + 3];
      }
      return m;
    };

    /** Solid </> in the site's mono face, sampled on the dot grid, extruded. */
    const buildCode = (): Model => {
      const off = document.createElement("canvas");
      off.width = Math.ceil(W);
      off.height = Math.ceil(H);
      const o = off.getContext("2d", { willReadFrequently: true });
      if (!o) return shuffleModel([]);
      const family =
        getComputedStyle(root).getPropertyValue("--font-mono").trim() || "ui-monospace, monospace";
      let fs = W * 0.5;
      o.font = `800 ${fs}px ${family}`;
      const tw = o.measureText("</>").width || 1;
      fs *= (W * 0.94) / tw;
      o.font = `800 ${fs}px ${family}`;
      o.textAlign = "center";
      o.textBaseline = "middle";
      o.fillStyle = "#000";
      o.fillText("</>", W / 2, H * 0.42);
      const img = o.getImageData(0, 0, off.width, off.height).data;
      const s = step * 0.92;
      const depth = step * 2.2;
      const pts: number[] = [];
      for (let y = s / 2; y < H; y += s) {
        for (let x = s / 2; x < W; x += s) {
          if (img[(Math.floor(y) * off.width + Math.floor(x)) * 4 + 3] < 128) continue;
          // front face, a mid layer and a back face: reads as a solid block
          pts.push(x - W / 2, y - H * 0.42, depth, step * 0.44);
          pts.push(x - W / 2, y - H * 0.42, 0, step * 0.4);
          pts.push(x - W / 2, y - H * 0.42, -depth, step * 0.44);
        }
      }
      return shuffleModel(pts);
    };

    /** Wireframe globe: latitude rings + meridians, dots along each line. */
    const buildGlobe = (): Model => {
      const R = Math.min(W * 0.47, H * 0.36);
      const gap = step * 1.05;
      const pts: number[] = [];
      for (const latDeg of [-60, -30, 0, 30, 60]) {
        const lat = (latDeg * Math.PI) / 180;
        const rr = R * Math.cos(lat);
        const y = -R * Math.sin(lat);
        const n = Math.max(8, Math.round((TAU * rr) / gap));
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          pts.push(rr * Math.cos(a), y, rr * Math.sin(a), latDeg === 0 ? step * 0.48 : step * 0.4);
        }
      }
      for (let k = 0; k < 6; k++) {
        const lon = (k / 6) * Math.PI;
        const n = Math.round((TAU * R) / gap);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          const x = R * Math.cos(a);
          const y = R * Math.sin(a);
          pts.push(x * Math.cos(lon), y, x * Math.sin(lon), step * 0.4);
        }
      }
      return shuffleModel(pts);
    };

    const model = (s: Exclude<Scene, "portrait">) => {
      let m = models.get(s);
      if (!m) {
        m = s === "code" ? buildCode() : buildGlobe();
        models.set(s, m);
      }
      return m;
    };

    /** Project a 3D scene into tx/ty/r1/a1 at time t (seconds). */
    const project = (s: Exclude<Scene, "portrait">, t: number) => {
      const m = model(s);
      const M = m.M || 1;
      const time = reduce ? 0 : t;
      const yaw = s === "globe" ? time * 0.35 : Math.sin(time * 0.8) * 0.5;
      const pitch = s === "globe" ? -0.38 : Math.sin(time * 0.55) * 0.12;
      const cyw = Math.cos(yaw);
      const syw = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const D = Math.max(W, H) * 1.6; // camera distance
      const zMax = s === "globe" ? Math.min(W * 0.47, H * 0.36) : step * 2.2 + W * 0.3;
      const ccx = W / 2;
      const ccy = H * 0.42;
      for (let i = 0; i < N; i++) {
        const k = i % M;
        const x0 = m.x[k] ?? 0;
        const y0 = m.y[k] ?? 0;
        const z0 = m.z[k] ?? 0;
        const x1 = x0 * cyw + z0 * syw; // yaw
        const z1 = -x0 * syw + z0 * cyw;
        const y2 = y0 * cp - z1 * sp; // pitch
        const z2 = y0 * sp + z1 * cp;
        const f = D / (D - z2);
        tx[i] = ccx + x1 * f;
        ty[i] = ccy + y2 * f;
        const depth = clamp01((z2 / zMax + 1) / 2); // 0 back … 1 front
        r1[i] = i < M ? (m.r[k] ?? 0) * f * (0.75 + 0.35 * depth) : 0;
        a1[i] = 0.3 + 0.7 * depth;
      }
    };

    const setStaticTargets = () => {
      tx.set(hx);
      ty.set(hy);
      r1.set(rPortrait);
      a1.fill(1);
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
      bx = f(); by = f(); rc = f(); ac = f(); sx = f(); sy = f(); cx = f(); cy = f();
      tx = f(); ty = f(); r0 = f(); r1 = f(); a0 = f(); a1 = f(); mDelay = f();
      ox = f(); oy = f(); vx = f(); vy = f();
      for (let i = 0; i < N; i++) {
        hx[i] = pts[4 * i];
        hy[i] = pts[4 * i + 1];
        nv[i] = pts[4 * i + 2];
        dv[i] = pts[4 * i + 3];
        lightDelay[i] = (1 - hy[i] / H) * 0.45 + Math.random() * 0.2;
      }
      models.clear();
      morph = null;
      readTheme();
      const s = scene();
      if (is3D(s)) project(s as Exclude<Scene, "portrait">, performance.now() / 1000);
      else setStaticTargets();
      backing = s === "portrait" ? 1 : 0;
      bx.set(tx);
      by.set(ty);
      rc.set(r1);
      ac.set(a1);
    };

    // ── Drawing ──────────────────────────────────────────────────────────
    const draw = (lightsT = 1) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W + 2 * BX, H + 2 * BY);
      if (waiting) return;
      ctx.translate(BX, BY);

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

      // Dots, batched into a few alpha levels (depth shading costs 4 fills).
      ctx.fillStyle = color;
      for (let level = 0; level < ALPHA_LEVELS.length; level++) {
        const lo = level === 0 ? -1 : (ALPHA_LEVELS[level - 1] + ALPHA_LEVELS[level]) / 2;
        const hi = level === ALPHA_LEVELS.length - 1 ? 2 : (ALPHA_LEVELS[level] + ALPHA_LEVELS[level + 1]) / 2;
        ctx.globalAlpha = ALPHA_LEVELS[level];
        ctx.beginPath();
        let any = false;
        for (let i = 0; i < N; i++) {
          const a = ac[i];
          if (a <= lo || a > hi) continue;
          let r = rc[i];
          if (lightsT < 1) r *= easeOut(clamp01((lightsT - lightDelay[i]) / 0.35));
          if (r < 0.35) continue;
          const x = bx[i] + ox[i];
          const y = by[i] + oy[i];
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, TAU);
          any = true;
        }
        if (any) ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    // ── Loop ─────────────────────────────────────────────────────────────
    const frame = (now: number) => {
      raf = 0;
      if (disposed || waiting) return;
      let busy = false;
      const t = now / 1000;
      const s = scene();

      let lightsT = 1;
      if (intro) {
        lightsT = clamp01((now - intro.start) / intro.dur);
        if (lightsT >= 1) {
          intro = null;
          wrap.dataset.loaded = "true";
        }
        busy = true;
      }

      // Live targets for a spinning scene.
      if (is3D(s)) {
        project(s as Exclude<Scene, "portrait">, t);
        if (!reduce) busy = true;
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
          ac[i] = a0[i] + (a1[i] - a0[i]) * lt;
        }
        backing = morph.back0 + (morph.back1 - morph.back0) * easeInOut(T);
        if (T >= 1) morph = null;
        busy = true;
      } else if (is3D(s)) {
        bx.set(tx);
        by.set(ty);
        rc.set(r1);
        ac.set(a1);
      }

      // Hover scatter.
      const want = !reduce && pointer.inside ? 1 : 0;
      hover += (want * (s === "portrait" ? 1 : 0) - hover) * 0.18;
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
      const s = scene();
      sx.set(bx);
      sy.set(by);
      r0.set(rc);
      a0.set(ac);
      if (is3D(s)) project(s as Exclude<Scene, "portrait">, performance.now() / 1000 + MORPH_MS / 1000);
      else setStaticTargets();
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
        back0: backing,
        back1: s === "portrait" ? 1 : 0,
      };
      wake();
      return s;
    };

    nextRef.current = () => {
      if (waiting || morph || intro) return null;
      return goTo((sceneIdx + 1) % SCENES.length);
    };

    // ── Input ────────────────────────────────────────────────────────────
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

      build();
      waiting = false;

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
      if (scene() === "portrait") {
        if (morph) r1.set(rPortrait);
        else rc.set(rPortrait);
      }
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
  }, [src]);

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
