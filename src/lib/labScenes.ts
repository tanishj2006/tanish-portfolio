// src/lib/labScenes.ts — the Lab's living dot specimens
//
// Five scenes, all dots, each composed around the lens at P (radius R), since
// the lens is where the next experiment sits:
//
//   radar          OceanFIR: a radar sweep over a dotted sea, an amber oil
//                  slick, a ship track with an AIS gap.
//   stadium        Aura: a dotted bowl seen from above, crowd density
//                  glowing section by section. The lens is the pitch.
//   intents        StreamVerse: Gujarati words breaking into dots that flow
//                  into six intent clusters around the lens.
//   viewfinder     Visual Product Search: brackets lock onto the lens, a
//                  scan line sweeps, one product in the ring is the match.
//   constellation  Archive: one star per repository; hover names it.
//
// Every dot goes through `push`, so the cursor scatters any scene the same
// way it scatters the hero portrait. Scenes build their dots once per size
// and only the scene you are on is drawn every frame.

export type SceneName = "radar" | "stadium" | "intents" | "viewfinder" | "constellation";
export type Colors = { dot: string; accent: string; dim: string };
export type Geometry = { w: number; h: number; px: number; py: number; R: number; g: number };
export type Pointer = { x: number; y: number; k: number };

export interface Scene {
  build(geo: Geometry): void;
  draw(ctx: CanvasRenderingContext2D, geo: Geometry, col: Colors, t: number, ptr: Pointer): void;
  /** Constellation only: index of the star under (x, y). */
  hit?(x: number, y: number): number;
  /** Constellation only: light star i from outside (-1 for none). */
  light?(i: number): void;
}

const TAU = Math.PI * 2;
const SCATTER = 90;

function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Batches dots by colour and quantised alpha: one fill per bucket. */
class Batch {
  private b = new Map<string, number[]>();
  add(color: string, alpha: number, x: number, y: number, r: number, ptr: Pointer) {
    if (alpha <= 0.02 || r <= 0.2) return;
    if (ptr.k > 0) {
      const dx = x - ptr.x;
      const dy = y - ptr.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < SCATTER * SCATTER) {
        const d = Math.sqrt(d2) || 1;
        const f = (1 - d / SCATTER) ** 2 * 24 * ptr.k;
        x += (dx / d) * f;
        y += (dy / d) * f;
      }
    }
    const key = `${color}|${Math.round(Math.min(1, alpha) * 20) / 20}`;
    let arr = this.b.get(key);
    if (!arr) this.b.set(key, (arr = []));
    arr.push(x, y, r);
  }
  flush(ctx: CanvasRenderingContext2D) {
    for (const [key, arr] of this.b) {
      const [color, a] = key.split("|");
      ctx.globalAlpha = Number(a);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < arr.length; i += 3) {
        ctx.moveTo(arr[i] + arr[i + 2], arr[i + 1]);
        ctx.arc(arr[i], arr[i + 1], arr[i + 2], 0, TAU);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    this.b.clear();
  }
}

/** Rasterise a path at low resolution; returns covered cell centres. */
function sample(
  x0: number,
  y0: number,
  w: number,
  h: number,
  step: number,
  paint: (c: CanvasRenderingContext2D) => void,
): [number, number][] {
  const cols = Math.max(1, Math.floor(w / step));
  const rows = Math.max(1, Math.floor(h / step));
  const off = document.createElement("canvas");
  off.width = cols;
  off.height = rows;
  const c = off.getContext("2d", { willReadFrequently: true });
  if (!c) return [];
  c.scale(cols / w, rows / h);
  c.translate(-x0, -y0);
  c.fillStyle = "#fff";
  c.strokeStyle = "#fff";
  paint(c);
  const data = c.getImageData(0, 0, cols, rows).data;
  const out: [number, number][] = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++)
      if (data[(y * cols + x) * 4 + 3] > 90) out.push([x0 + (x + 0.5) * step, y0 + (y + 0.5) * step]);
  return out;
}

const inLens = (x: number, y: number, g: Geometry, pad = 0.96) =>
  (x - g.px) ** 2 + (y - g.py) ** 2 < (g.R * pad) ** 2;

// ── OceanFIR ──────────────────────────────────────────────────────────────
function radar(): Scene {
  let grid: { x: number; y: number; a: number; d: number }[] = [];
  let rings: [number, number][] = [];
  let slick: [number, number][] = [];
  let slickAng = 0;
  let track: [number, number][] = [];
  let ship: [number, number] = [0, 0];
  let Rr = 0;
  const batch = new Batch();
  return {
    build(geo) {
      const { w, h, px, py, R, g } = geo;
      Rr = R * 2.7;
      grid = [];
      for (let y = g / 2; y < h; y += g)
        for (let x = g / 2; x < w; x += g) {
          if (inLens(x, y, geo)) continue;
          grid.push({ x, y, a: Math.atan2(y - py, x - px), d: Math.hypot(x - px, y - py) });
        }
      rings = [];
      for (const k of [1.3, 1.9, 2.5]) {
        const rad = R * k;
        const n = Math.round((TAU * rad) / (g * 0.7));
        for (let i = 0; i < n; i++) rings.push([px + Math.cos((i / n) * TAU) * rad, py + Math.sin((i / n) * TAU) * rad]);
      }
      slickAng = -0.75;
      const sx = px + Math.cos(slickAng) * R * 1.75;
      const sy = py + Math.sin(slickAng) * R * 1.75;
      const sr = R * 0.36;
      slick = sample(sx - sr * 1.5, sy - sr * 1.5, sr * 3, sr * 3, g * 0.5, (c) => {
        c.beginPath();
        for (let i = 0; i <= 64; i++) {
          const th = (i / 64) * TAU;
          const r = sr * (1 + 0.28 * Math.sin(3 * th) + 0.14 * Math.sin(5 * th + 1));
          const x = sx + Math.cos(th) * r * 1.3;
          const y = sy + Math.sin(th) * r * 0.8;
          if (i === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.fill();
      });
      // Ship track: in from the far left, a gap (the AIS blackout), then the
      // ship sitting next to the slick.
      const a0: [number, number] = [w * 0.03, py + R * 1.15];
      const a1: [number, number] = [sx - sr * 1.7, sy + sr * 0.9];
      track = [];
      const len = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]);
      const n = Math.floor(len / (g * 0.55));
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        if (u > 0.55 && u < 0.74) continue;
        const bend = Math.sin(u * Math.PI) * R * 0.35;
        track.push([a0[0] + (a1[0] - a0[0]) * u, a0[1] + (a1[1] - a0[1]) * u + bend]);
      }
      ship = a1;
    },
    draw(ctx, geo, col, t, ptr) {
      const { R, g, px, py } = geo;
      const sweep = (t * 0.7) % TAU;
      const r0 = g * 0.16;
      for (const p of grid) {
        let a = 0.05;
        if (p.d < Rr) {
          const lag = (((sweep - p.a) % TAU) + TAU) % TAU;
          a = 0.07 + 0.55 * Math.exp(-lag * 1.8);
        }
        batch.add(col.dot, a, p.x, p.y, r0, ptr);
      }
      for (const [x, y] of rings) batch.add(col.dot, 0.3, x, y, r0 * 0.9, ptr);
      const sl = (((sweep - slickAng) % TAU) + TAU) % TAU;
      const glow = 0.5 + 0.45 * Math.exp(-sl * 1.5);
      for (const [x, y] of slick) batch.add(col.accent, glow, x, y, g * 0.17, ptr);
      for (const [x, y] of track) batch.add(col.dot, 0.55, x, y, r0 * 1.1, ptr);
      batch.add(col.dot, 0.95, ship[0], ship[1], g * 0.32, ptr);
      for (let d = R * 1.02; d < Rr; d += g * 0.45)
        batch.add(col.accent, 0.85 * (1 - (d - R) / (Rr - R)) + 0.1, px + Math.cos(sweep) * d, py + Math.sin(sweep) * d, r0 * 1.2, ptr);
      batch.flush(ctx);
    },
  };
}

// ── Aura ──────────────────────────────────────────────────────────────────
function stadium(): Scene {
  let seats: { x: number; y: number; sec: number; h: number }[] = [];
  let rim: [number, number][] = [];
  let gates: [number, number][] = [];
  const SECTIONS = 16;
  const batch = new Batch();
  return {
    build(geo) {
      const { px, py, R, g } = geo;
      const rand = rng(11);
      seats = [];
      for (let k = 0; k < 9; k++) {
        const rx = R * (1.15 + k * 0.17);
        const ry = rx * 0.7;
        const circ = TAU * Math.sqrt((rx * rx + ry * ry) / 2);
        const n = Math.round(circ / (g * 0.72));
        for (let i = 0; i < n; i++) {
          const th = (i / n) * TAU;
          const s = (th / TAU) * SECTIONS;
          const f = s - Math.floor(s);
          if (f < 0.07 || f > 0.93) continue; // aisles
          seats.push({ x: px + Math.cos(th) * rx, y: py + Math.sin(th) * ry, sec: Math.floor(s), h: rand() });
        }
      }
      const rx = R * 2.75;
      const ry = rx * 0.7;
      rim = [];
      const n = Math.round((TAU * rx) / (g * 0.6));
      for (let i = 0; i < n; i++) rim.push([px + Math.cos((i / n) * TAU) * rx, py + Math.sin((i / n) * TAU) * ry]);
      gates = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((th) => [
        px + Math.cos(th) * rx * 1.08,
        py + Math.sin(th) * ry * 1.12,
      ]);
    },
    draw(ctx, geo, col, t, ptr) {
      const r0 = geo.g * 0.2;
      for (const s of seats) {
        const dens = 0.45 + 0.4 * Math.sin(t * 0.55 + s.sec * 1.7) + 0.15 * Math.sin(t * 1.3 + s.sec);
        const full = s.h < dens * 0.85;
        batch.add(full ? col.accent : col.dot, full ? 0.75 : 0.16, s.x, s.y, r0, ptr);
      }
      for (const [x, y] of rim) batch.add(col.dot, 0.35, x, y, r0 * 0.8, ptr);
      gates.forEach(([x, y], i) => batch.add(i === 0 ? col.accent : col.dot, 0.9, x, y, geo.g * 0.3, ptr));
      batch.flush(ctx);
    },
  };
}

// ── StreamVerse ───────────────────────────────────────────────────────────
function intents(): Scene {
  let words: [number, number][] = [];
  let clusters: { x: number; y: number; pts: [number, number][] }[] = [];
  let flows: { sx: number; sy: number; cx: number; cy: number; tx: number; ty: number; ph: number }[] = [];
  const batch = new Batch();
  return {
    build(geo) {
      const { w, h, px, py, R, g } = geo;
      const size = Math.min(h * 0.14, w * 0.1);
      const wx = w * 0.06;
      const wy = h * 0.12;
      words = sample(wx, wy, w * 0.42, size * 1.6, g * 0.42, (c) => {
        c.font = `600 ${size}px "Gujarati Sangam MN", "Noto Sans Gujarati", "Shruti", system-ui, sans-serif`;
        c.textBaseline = "top";
        c.fillText("કેમ છો, કઈ ફિલ્મ?", wx, wy + size * 0.2);
      });
      clusters = [];
      for (let j = 0; j < 6; j++) {
        const th = -Math.PI / 2 + (j / 6) * TAU + 0.3;
        const x = px + Math.cos(th) * R * 1.85;
        const y = py + Math.sin(th) * R * 1.55;
        const cr = R * 0.3;
        const pts: [number, number][] = [];
        for (let yy = -cr; yy <= cr; yy += g * 0.5)
          for (let xx = -cr; xx <= cr; xx += g * 0.5) if (xx * xx + yy * yy <= cr * cr) pts.push([x + xx, y + yy]);
        clusters.push({ x, y, pts });
      }
      const rand = rng(23);
      flows = [];
      for (let i = 0; i < 160 && words.length; i++) {
        const [sx, sy] = words[Math.floor(rand() * words.length)];
        const c = clusters[Math.floor(rand() * 6)];
        flows.push({
          sx,
          sy,
          tx: c.x + (rand() - 0.5) * R * 0.3,
          ty: c.y + (rand() - 0.5) * R * 0.3,
          cx: (sx + c.x) / 2 + (rand() - 0.5) * R,
          cy: Math.max(sy, c.y) + R * 0.4 * rand(),
          ph: rand(),
        });
      }
    },
    draw(ctx, geo, col, t, ptr) {
      const r0 = geo.g * 0.18;
      for (const [x, y] of words) batch.add(col.dot, 0.85, x, y, r0, ptr);
      clusters.forEach((c, j) => {
        const a = 0.35 + 0.2 * Math.sin(t * 0.9 + j);
        for (const [x, y] of c.pts) batch.add(j % 2 ? col.dot : col.accent, a, x, y, r0, ptr);
      });
      for (const f of flows) {
        const u = (t * 0.09 + f.ph) % 1;
        const v = 1 - u;
        const x = v * v * f.sx + 2 * v * u * f.cx + u * u * f.tx;
        const y = v * v * f.sy + 2 * v * u * f.cy + u * u * f.ty;
        batch.add(col.accent, Math.sin(Math.PI * u) * 0.9, x, y, r0 * 1.1, ptr);
      }
      batch.flush(ctx);
    },
  };
}

// ── Visual Product Search ────────────────────────────────────────────────
function viewfinder(): Scene {
  let icons: { pts: [number, number][]; match: boolean }[] = [];
  const batch = new Batch();
  const shapes: ((c: CanvasRenderingContext2D, x: number, y: number, s: number) => void)[] = [
    (c, x, y, s) => {
      // mug
      c.fillRect(x - s * 0.35, y - s * 0.35, s * 0.6, s * 0.7);
      c.lineWidth = s * 0.12;
      c.beginPath();
      c.arc(x + s * 0.3, y, s * 0.18, -Math.PI / 2, Math.PI / 2);
      c.stroke();
    },
    (c, x, y, s) => {
      // bottle
      c.fillRect(x - s * 0.18, y - s * 0.15, s * 0.36, s * 0.6);
      c.fillRect(x - s * 0.08, y - s * 0.45, s * 0.16, s * 0.3);
    },
    (c, x, y, s) => {
      // sneaker
      c.beginPath();
      c.moveTo(x - s * 0.5, y + s * 0.25);
      c.lineTo(x - s * 0.45, y - s * 0.1);
      c.lineTo(x - s * 0.15, y - s * 0.3);
      c.quadraticCurveTo(x, y, x + s * 0.3, y + s * 0.02);
      c.quadraticCurveTo(x + s * 0.5, y + s * 0.05, x + s * 0.5, y + s * 0.25);
      c.closePath();
      c.fill();
    },
    (c, x, y, s) => {
      // watch
      c.fillRect(x - s * 0.12, y - s * 0.5, s * 0.24, s);
      c.beginPath();
      c.arc(x, y, s * 0.28, 0, TAU);
      c.fill();
    },
  ];
  return {
    build(geo) {
      const { px, py, R, g } = geo;
      icons = [];
      for (let i = 0; i < 8; i++) {
        const th = (i / 8) * TAU - Math.PI / 2 + Math.PI / 8;
        const x = px + Math.cos(th) * R * 2.15;
        const y = py + Math.sin(th) * R * 1.7;
        const s = R * 0.55;
        const shape = shapes[i % 4];
        icons.push({
          pts: sample(x - s, y - s, s * 2, s * 2, g * 0.42, (c) => shape(c, x, y, s)),
          match: i === 2,
        });
      }
    },
    draw(ctx, geo, col, t, ptr) {
      const { w, h, px, py, R, g } = geo;
      const r0 = g * 0.17;
      for (const ic of icons)
        for (const [x, y] of ic.pts) batch.add(ic.match ? col.accent : col.dot, ic.match ? 0.9 : 0.45, x, y, r0, ptr);
      // Brackets lock onto the lens on a loop.
      const cyc = (t % 3.2) / 3.2;
      const lock = cyc < 0.45 ? 1 - (1 - cyc / 0.45) ** 3 : 1;
      const half = R * (1.5 - 0.36 * lock);
      const arm = R * 0.32;
      const corners: [number, number, number, number][] = [
        [-1, -1, 1, 1],
        [1, -1, -1, 1],
        [1, 1, -1, -1],
        [-1, 1, 1, -1],
      ];
      for (const [sx, sy, dx, dy] of corners) {
        const cx = px + sx * half;
        const cy = py + sy * half;
        for (let d = 0; d <= arm; d += g * 0.4) {
          batch.add(col.accent, 0.95, cx + dx * d, cy, r0 * 1.2, ptr);
          batch.add(col.accent, 0.95, cx, cy + dy * d, r0 * 1.2, ptr);
        }
      }
      // Scan line.
      const sy = ((t * 0.22) % 1) * h;
      for (let x = g / 2; x < w; x += g * 0.55) {
        if (inLens(x, sy, geo, 1)) continue;
        batch.add(col.accent, 0.35, x, sy, r0, ptr);
      }
      batch.flush(ctx);
    },
  };
}

// ── Archive ───────────────────────────────────────────────────────────────
function constellation(count: number, clearCorner = true): Scene {
  let stars: { x: number; y: number; r: number; ph: number }[] = [];
  let links: [number, number][] = [];
  let hover = -1;
  const batch = new Batch();
  return {
    build(geo) {
      const { w, h, g } = geo;
      const rand = rng(31);
      stars = [];
      let guard = 0;
      while (stars.length < count && guard++ < 4000) {
        const x = w * (0.06 + rand() * 0.88);
        const y = h * (0.08 + rand() * 0.84);
        // Keep the label corner (bottom-left) clear.
        if (clearCorner && x < w * 0.45 && y > h * 0.42) continue;
        if (stars.some((s) => Math.hypot(s.x - x, s.y - y) < g * 4.5)) continue;
        stars.push({ x, y, r: g * (0.22 + rand() * 0.16), ph: rand() * TAU });
      }
      const seen = new Set<string>();
      links = [];
      stars.forEach((s, i) => {
        const near = stars
          .map((o, j) => [j, Math.hypot(o.x - s.x, o.y - s.y)] as const)
          .filter(([j]) => j !== i)
          .sort((a, b) => a[1] - b[1])
          .slice(0, 2);
        for (const [j] of near) {
          const key = i < j ? `${i}-${j}` : `${j}-${i}`;
          if (!seen.has(key)) {
            seen.add(key);
            links.push([i, j]);
          }
        }
      });
    },
    draw(ctx, geo, col, t, ptr) {
      const step = geo.g * 0.6;
      for (const [i, j] of links) {
        const a = stars[i];
        const b = stars[j];
        const n = Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / step);
        for (let k = 1; k < n; k++)
          batch.add(col.dot, 0.16, a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n, geo.g * 0.09, ptr);
      }
      stars.forEach((s, i) => {
        const on = i === hover;
        batch.add(on ? col.accent : col.dot, on ? 1 : 0.55 + 0.35 * Math.sin(t * 1.4 + s.ph), s.x, s.y, on ? s.r * 1.6 : s.r, ptr);
      });
      batch.flush(ctx);
    },
    hit(x, y) {
      let best = -1;
      let bd = 26;
      stars.forEach((s, i) => {
        const d = Math.hypot(s.x - x, s.y - y);
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      hover = best;
      return best;
    },
    light(i) {
      hover = i;
    },
  };
}

export function createScene(name: SceneName, count = 21, clearCorner = true): Scene {
  switch (name) {
    case "radar":
      return radar();
    case "stadium":
      return stadium();
    case "intents":
      return intents();
    case "viewfinder":
      return viewfinder();
    default:
      return constellation(count, clearCorner);
  }
}
