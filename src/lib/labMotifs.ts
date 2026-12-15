// src/lib/labMotifs.ts — dot-art visuals for Lab levels without screenshots
//
// Same language as the hero portrait and the S2 city: everything is drawn
// as dots on a 2D canvas, sampled from a shape. Each motif draws once per
// size/theme change; nothing animates (the Lab's zoom is the motion).

export type MotifName = "words" | "scan";

type Colors = { dot: string; accent: string; dim: string };

const TAU = Math.PI * 2;

function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rasterise a shape at low resolution, return the cells it covers. */
function sample(w: number, h: number, step: number, paint: (c: CanvasRenderingContext2D) => void) {
  const cols = Math.max(1, Math.floor(w / step));
  const rows = Math.max(1, Math.floor(h / step));
  const off = document.createElement("canvas");
  off.width = cols;
  off.height = rows;
  const c = off.getContext("2d", { willReadFrequently: true });
  if (!c) return [] as [number, number][];
  c.scale(cols / w, rows / h);
  c.fillStyle = "#fff";
  c.strokeStyle = "#fff";
  paint(c);
  const data = c.getImageData(0, 0, cols, rows).data;
  const out: [number, number][] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (data[(y * cols + x) * 4 + 3] > 90) out.push([(x + 0.5) * step, (y + 0.5) * step]);
    }
  }
  return out;
}

function dots(ctx: CanvasRenderingContext2D, pts: [number, number][], r: number) {
  ctx.beginPath();
  for (const [x, y] of pts) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
  }
  ctx.fill();
}

/** StreamVerse: a Gujarati greeting that breaks apart into drifting dots. */
function words(ctx: CanvasRenderingContext2D, w: number, h: number, col: Colors) {
  const step = Math.max(5, Math.min(9, w / 70));
  const r = step * 0.3;
  const size = Math.min(h * 0.24, w * 0.2);
  const pts = sample(w, h, step, (c) => {
    c.font = `600 ${size}px "Gujarati Sangam MN", "Noto Sans Gujarati", "Shruti", system-ui, sans-serif`;
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillText("કેમ છો", w * 0.08, h * 0.22);
  });
  const rand = rng(7);
  const solid: [number, number][] = [];
  const loose: [number, number][] = [];
  for (const [x, y] of pts) {
    // The right side of the word comes apart and drifts right and down.
    const t = Math.max(0, (x / w - 0.42) / 0.5);
    if (rand() < t * 0.85) {
      const d = t * w * 0.28 * (0.4 + rand());
      loose.push([x + d, y + (rand() - 0.5) * t * h * 0.18]);
    } else solid.push([x, y]);
  }
  ctx.fillStyle = col.dot;
  dots(ctx, solid, r);
  ctx.fillStyle = col.accent;
  dots(ctx, loose, r * 0.9);

  // Intent labels as a faint dotted baseline.
  ctx.fillStyle = col.dim;
  const base: [number, number][] = [];
  for (let x = w * 0.08; x < w * 0.92; x += step) base.push([x, h * 0.88]);
  dots(ctx, base, r * 0.6);
}

/** Visual Product Search: a dotted product in a scan frame, scan line across. */
function scan(ctx: CanvasRenderingContext2D, w: number, h: number, col: Colors) {
  const step = Math.max(5, Math.min(9, w / 70));
  const r = step * 0.3;
  const cx = w * 0.5;
  const cy = h * 0.25;
  const s = Math.min(w * 0.26, h * 0.2);
  const pts = sample(w, h, step, (c) => {
    // A simple sneaker silhouette.
    c.beginPath();
    c.moveTo(cx - s * 1.0, cy + s * 0.35);
    c.lineTo(cx - s * 0.95, cy - s * 0.05);
    c.quadraticCurveTo(cx - s * 0.75, cy - s * 0.15, cx - s * 0.55, cy - s * 0.45);
    c.lineTo(cx - s * 0.2, cy - s * 0.45);
    c.quadraticCurveTo(cx - s * 0.05, cy - s * 0.05, cx + s * 0.45, cy + s * 0.0);
    c.quadraticCurveTo(cx + s * 1.0, cy + s * 0.05, cx + s * 1.0, cy + s * 0.35);
    c.closePath();
    c.fill();
  });
  ctx.fillStyle = col.dot;
  dots(ctx, pts, r);

  // Scan frame: four corner brackets in the accent.
  ctx.strokeStyle = col.accent;
  ctx.lineWidth = Math.max(1.5, step * 0.28);
  ctx.lineCap = "round";
  const fx0 = cx - s * 1.25;
  const fx1 = cx + s * 1.25;
  const fy0 = cy - s * 0.8;
  const fy1 = cy + s * 0.7;
  const k = s * 0.22;
  ctx.beginPath();
  ctx.moveTo(fx0, fy0 + k);
  ctx.lineTo(fx0, fy0);
  ctx.lineTo(fx0 + k, fy0);
  ctx.moveTo(fx1 - k, fy0);
  ctx.lineTo(fx1, fy0);
  ctx.lineTo(fx1, fy0 + k);
  ctx.moveTo(fx1, fy1 - k);
  ctx.lineTo(fx1, fy1);
  ctx.lineTo(fx1 - k, fy1);
  ctx.moveTo(fx0 + k, fy1);
  ctx.lineTo(fx0, fy1);
  ctx.lineTo(fx0, fy1 - k);
  ctx.stroke();

  // Scan line as a row of accent dots.
  ctx.fillStyle = col.accent;
  const line: [number, number][] = [];
  for (let x = fx0 + step; x < fx1 - step / 2; x += step) line.push([x, cy - s * 0.12]);
  dots(ctx, line, r * 0.8);
}

export function drawMotif(canvas: HTMLCanvasElement, name: MotifName) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  // Layout size, not getBoundingClientRect: the Lab scales levels with
  // transforms, and a level waiting in the window would measure 1/16 size.
  const w = canvas.offsetWidth;
  const h = canvas.offsetHeight;
  if (!w || !h) return;
  // Drawn at up to 2x so it stays crisp while the Lab zooms it up.
  const dpr = Math.min((window.devicePixelRatio || 1) * 1.5, 3);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const cs = getComputedStyle(document.documentElement);
  const chalk = cs.getPropertyValue("--color-chalk").trim() || "#f2ede4";
  const col: Colors = {
    dot: chalk,
    accent: cs.getPropertyValue("--color-signal").trim() || "#ffb547",
    dim: cs.getPropertyValue("--color-rule-strong").trim() || "#34303c",
  };
  if (name === "words") words(ctx, w, h, col);
  else scan(ctx, w, h, col);
}
