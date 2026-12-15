// src/lib/skyline.ts — the dot city under S2's statement
//
// A generic skyline (no landmarks, no particular city) drawn as a dot grid,
// the same language as the hero portrait. Two layers:
//
//   base     every building cell as a faint dot. Drawn once per resize/theme
//            into an offscreen canvas, then blitted.
//   windows  a subset of cells that switch on left to right as `progress`
//            goes 0 -> 1, each with a little random lead/lag so the front is
//            ragged like a real city, not a wipe.
//
// Everything is seeded, so the city is the same on every visit and server and
// client never disagree (the canvas is client-only anyway). Redraws only when
// progress, size or theme change; there is no loop.

const SEED = 20261215;

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

export type Skyline = {
  setProgress(p: number): void;
  refresh(): void;
  destroy(): void;
};

export function createSkyline(canvas: HTMLCanvasElement, initial = 0): Skyline {
  const ctx = canvas.getContext("2d");
  const root = document.documentElement;
  let W = 0;
  let H = 0;
  let dpr = 1;
  let s = 10;
  let base: HTMLCanvasElement | null = null;
  let wx = new Float32Array(0);
  let wy = new Float32Array(0);
  let wAt = new Float32Array(0);
  let wA = new Float32Array(0);
  let progress = clamp01(initial);
  let lit = "#ffb547";
  let dim = "rgba(242,237,228,0.07)";
  let litScale = 1;

  const readTheme = () => {
    const day = root.dataset.theme === "day";
    const cs = getComputedStyle(root);
    lit = cs.getPropertyValue("--color-signal").trim() || lit;
    const chalk = cs.getPropertyValue("--color-chalk").trim() || "#f2ede4";
    dim = hexA(chalk, day ? 0.12 : 0.07);
    // Brass on paper needs more weight to read than amber at night.
    litScale = day ? 1.35 : 1;
  };

  const layout = () => {
    if (!ctx) return;
    const r = canvas.getBoundingClientRect();
    W = r.width;
    H = r.height;
    if (!W || !H) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    s = Math.max(7, Math.min(11, W / 140));
    const cols = Math.floor(W / s);
    const rows = Math.floor(H / s);
    const rnd = mulberry32(SEED);

    // Walk the street left to right laying down buildings.
    const height = new Int16Array(cols);
    const left = new Int16Array(cols); // column where this building starts
    const right = new Int16Array(cols);
    let c = 0;
    while (c < cols) {
      const bw = 3 + Math.floor(rnd() * 7);
      const tower = rnd() < 0.18;
      const h = Math.round(rows * (tower ? 0.82 + rnd() * 0.18 : 0.28 + rnd() * 0.55));
      const stepped = rnd() < 0.3;
      for (let k = 0; k < bw && c + k < cols; k++) {
        const edge = k === 0 || k === bw - 1;
        height[c + k] = Math.max(2, h - (stepped && edge ? 2 : 0));
        left[c + k] = c;
        right[c + k] = Math.min(cols - 1, c + bw - 1);
      }
      c += bw + (rnd() < 0.35 ? 1 : 0);
    }

    const bx: number[] = [];
    const by: number[] = [];
    const xs: number[] = [];
    const ys: number[] = [];
    const at: number[] = [];
    const al: number[] = [];
    const ox = (W - cols * s) / 2 + s / 2;
    for (let col = 0; col < cols; col++) {
      const h = height[col];
      for (let row = 0; row < h; row++) {
        const x = ox + col * s;
        const y = H - s / 2 - row * s;
        bx.push(x);
        by.push(y);
        const inner = col !== left[col] && col !== right[col];
        if (inner && row % 2 === 1 && row < h - 1 && rnd() < 0.7) {
          xs.push(x);
          ys.push(y);
          at.push((x / W) * 0.84 + rnd() * 0.14);
          al.push(0.22 + rnd() * 0.38);
        }
      }
    }
    wx = Float32Array.from(xs);
    wy = Float32Array.from(ys);
    wAt = Float32Array.from(at);
    wA = Float32Array.from(al);

    const b = base ?? document.createElement("canvas");
    b.width = canvas.width;
    b.height = canvas.height;
    const bctx = b.getContext("2d");
    if (bctx) {
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bctx.clearRect(0, 0, W, H);
      bctx.fillStyle = dim;
      bctx.beginPath();
      const r0 = s * 0.16;
      for (let i = 0; i < bx.length; i++) {
        bctx.moveTo(bx[i] + r0, by[i]);
        bctx.arc(bx[i], by[i], r0, 0, Math.PI * 2);
      }
      bctx.fill();
    }
    base = b;
  };

  const draw = () => {
    if (!ctx || !W || !base) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(base, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = lit;
    const r = s * 0.27;
    for (let i = 0; i < wx.length; i++) {
      const t = clamp01((progress - wAt[i]) / 0.05);
      if (t <= 0) continue;
      ctx.globalAlpha = Math.min(1, wA[i] * litScale) * t;
      ctx.beginPath();
      ctx.arc(wx[i], wy[i], r * (0.6 + 0.4 * t), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const refresh = () => {
    readTheme();
    layout();
    draw();
  };

  const ro = new ResizeObserver(refresh);
  ro.observe(canvas);
  const mo = new MutationObserver(refresh);
  mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  refresh();

  return {
    setProgress(p: number) {
      const next = clamp01(p);
      if (Math.abs(next - progress) < 0.0005) return;
      progress = next;
      draw();
    },
    refresh,
    destroy() {
      ro.disconnect();
      mo.disconnect();
    },
  };
}

function hexA(hex: string, a: number) {
  const h = hex.replace("#", "");
  if (h.length !== 6) return `rgba(242,237,228,${a})`;
  const n = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return `rgba(${n[0]},${n[1]},${n[2]},${a})`;
}
