"use client";
// src/components/sections/Lab.tsx — S4: The Lab (a microscope)
//
// Experiments as living dot specimens, viewed through a round lens. The stage
// pins; each level fills the whole field, and the next experiment is visible
// inside the lens at the vanishing point P. Scrolling dives through the lens:
// it opens up, the next specimen fills the field, and the one after it waits
// in the lens. A HUD (ring, crosshair, magnification ×1 → ×256) stays fixed,
// like an eyepiece. The thread dot is the crosshair centre, and on the last
// level it settles as the full stop after "Everything else".
//
// Geometry: every level is the same box scaled by Z^(p − i) about P, where p
// is the scroll position in levels. Level i+1 is clipped to a circle of
// radius R·Z in its own space, which is exactly the lens (radius R) of level
// i on screen; in the last stretch of the zoom the circle opens to the whole
// field.
//
// Without JS or with reduced motion the same markup is a list of still
// specimens with their labels. All text is server-rendered.

import { useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { useGSAPContext } from "@/hooks/useGSAPContext";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { lab } from "@/lib/content";
import { ARCHIVE_NAMES } from "@/lib/archive";
import { thread } from "@/lib/thread";
import { sound } from "@/lib/sound";
import { createScene, type Colors, type Geometry, type Pointer, type SceneName } from "@/lib/labScenes";
import CornerTicks from "@/components/ui/CornerTicks";

const Z = 4;
const LEAD = 0.25;
const TAIL = 0.4;
const STILL_T = 2.4; // the moment a still specimen is drawn at

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
const repoUrl = (name: string) => `https://github.com/tanishj2006/${name}`;

/** `archive`: live repository names from the server (falls back to the
 *  static list), so the count here matches the /work archive. */
export default function Lab({ archive = ARCHIVE_NAMES }: { archive?: string[] }) {
  const root = useRef<HTMLElement>(null);
  // Read inside the GSAP setup; a ref keeps that setup from re-running.
  const names = useRef(archive);
  const stage = useRef<HTMLDivElement>(null);
  const scope = useRef<HTMLDivElement>(null);
  const hud = useRef<SVGSVGElement>(null);
  const tip = useRef<HTMLSpanElement>(null);

  useGSAPContext(
    (ctx) => {
      const sc = scope.current;
      if (!sc) return;
      const motion = !!ctx.conditions?.motion;
      const desktop = !!ctx.conditions?.desktop;
      const levels = gsap.utils.toArray<HTMLElement>("[data-level]");
      const canvases = gsap.utils.toArray<HTMLCanvasElement>("[data-scene]");
      const n = levels.length;
      if (!n) return;

      const PF = desktop ? { x: 0.66, y: 0.5 } : { x: 0.5, y: 0.38 };
      const RF = desktop ? 0.17 : 0.2;
      const scenes = canvases.map((c) => createScene(c.dataset.scene as SceneName, names.current.length));
      const c2d = canvases.map((c) => c.getContext("2d"));
      let geos: Geometry[] = [];
      let colors: Colors = { dot: "#f2ede4", accent: "#ffb547", dim: "#34303c" };
      const noPtr: Pointer = { x: -1e4, y: -1e4, k: 0 };
      const dpr = () => Math.min(window.devicePixelRatio || 1, 1.5);

      const readColors = () => {
        const cs = getComputedStyle(document.documentElement);
        colors = {
          dot: cs.getPropertyValue("--color-chalk").trim() || colors.dot,
          accent: cs.getPropertyValue("--color-signal").trim() || colors.accent,
          dim: cs.getPropertyValue("--color-rule-strong").trim() || colors.dim,
        };
      };
      const drawOne = (i: number, t: number, ptr: Pointer = noPtr) => {
        const c = c2d[i];
        const geo = geos[i];
        if (!c || !geo) return;
        const d = dpr();
        c.setTransform(d, 0, 0, d, 0, 0);
        c.clearRect(0, 0, geo.w, geo.h);
        scenes[i].draw(c, geo, colors, t, ptr);
      };
      const drawAll = () => canvases.forEach((_, i) => drawOne(i, STILL_T + i * 0.7));

      const layout = () => {
        geos = canvases.map((c, i) => {
          const w = c.offsetWidth;
          const h = c.offsetHeight;
          const g = Math.max(10, Math.min(16, Math.min(w, h) / 50));
          const geo: Geometry = { w, h, px: PF.x * w, py: PF.y * h, R: Math.min(w, h) * RF, g };
          const d = dpr();
          c.width = Math.round(w * d);
          c.height = Math.round(h * d);
          scenes[i].build(geo);
          return geo;
        });
        drawAll();
        layoutHud();
      };

      const mo = new MutationObserver(() => {
        readColors();
        drawAll();
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      readColors();

      // ── Still specimens (reduced motion) ──────────────────────────────
      if (!motion) {
        const ro = new ResizeObserver(layout);
        canvases.forEach((c) => ro.observe(c));
        layout();
        return () => {
          ro.disconnect();
          mo.disconnect();
        };
      }

      sc.setAttribute("data-mode", "zoom");
      levels.forEach((el, i) => {
        el.style.transformOrigin = `${PF.x * 100}% ${PF.y * 100}%`;
        el.style.zIndex = String(i + 1);
      });

      // ── HUD: lens ring, ticks, crosshair, magnification ────────────────
      function layoutHud() {
        const svg = hud.current;
        const geo = geos[0];
        if (!svg || !geo) return;
        const { w, h, px, py, R } = geo;
        svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
        const ring = svg.querySelector('[data-hud="ring"]');
        ring?.setAttribute("cx", String(px));
        ring?.setAttribute("cy", String(py));
        ring?.setAttribute("r", String(R));
        let ticks = "";
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * Math.PI * 2;
          const l = k % 6 === 0 ? 10 : 5;
          ticks += `M${px + Math.cos(a) * (R + 4)} ${py + Math.sin(a) * (R + 4)}L${px + Math.cos(a) * (R + 4 + l)} ${py + Math.sin(a) * (R + 4 + l)}`;
        }
        svg.querySelector('[data-hud="ticks"]')?.setAttribute("d", ticks);
        const a = R * 1.22;
        const b = R * 1.62;
        svg
          .querySelector('[data-hud="cross"]')
          ?.setAttribute("d", `M${px - b} ${py}H${px - a}M${px + a} ${py}H${px + b}M${px} ${py - b}V${py - a}M${px} ${py + a}V${py + b}`);
        // Readout in the top-right corner, like an instrument display, so it
        // never sits on top of a specimen.
        const gutter = w >= 1024 ? 96 : w >= 768 ? 64 : 24;
        const mag = svg.querySelector('[data-hud="mag"]');
        mag?.setAttribute("x", String(w - gutter));
        mag?.setAttribute("y", "34");
        const field = svg.querySelector('[data-hud="field"]');
        field?.setAttribute("x", String(w - gutter));
        field?.setAttribute("y", "52");
      }

      const ro = new ResizeObserver(() => {
        layout();
        render();
      });
      ro.observe(sc);
      layout();

      // ── Zoom ──────────────────────────────────────────────────────────
      const state = { p: 0 };
      let home = -1;
      let lastP = -1;
      const magEl = hud.current?.querySelector('[data-hud="mag"]');
      const fieldEl = hud.current?.querySelector('[data-hud="field"]');
      const render = () => {
        const p = state.p;
        const R = geos[0]?.R ?? 0;
        levels.forEach((el, i) => {
          const d = p - i;
          if (d < -2.2 || d > 0.95) {
            el.style.visibility = "hidden";
            return;
          }
          el.style.visibility = "visible";
          el.style.transform = `scale(${Math.pow(Z, d)})`;
          el.style.opacity = d > 0 ? String(1 - smooth((d - 0.3) / 0.5)) : "1";
          // In the lens: clipped to it. Near home: the lens opens up.
          el.style.clipPath =
            d < -0.02
              ? `circle(${R * Z * (1 + 8 * smooth((d + 0.4) / 0.4))}px at ${PF.x * 100}% ${PF.y * 100}%)`
              : "none";
          const label = el.querySelector<HTMLElement>("[data-level-text]");
          if (label) label.style.opacity = String(1 - clamp01(Math.abs(d) * 3.5));
        });
        const hNow = Math.max(0, Math.min(n - 1, Math.round(p)));
        // Sound: the hum follows the zoom while it moves; a click per specimen.
        if (sound.enabled && p !== lastP) sound.hum(p);
        lastP = p;
        if (hNow !== home && home >= 0) sound.level();
        if (hNow !== home) {
          home = hNow;
          levels.forEach((el, i) => el.toggleAttribute("data-home", i === hNow));
        }
        const mag = Math.pow(Z, Math.max(0, p));
        if (magEl) magEl.textContent = `MAG ×${mag < 10 ? mag.toFixed(1) : Math.round(mag)}`;
        if (fieldEl) fieldEl.textContent = `FIELD ${String(hNow + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`;
        if (hud.current) hud.current.style.opacity = String(1 - smooth((p - (n - 2) - 0.45) / 0.5));
      };

      const tl = gsap.timeline({
        onUpdate: render,
        scrollTrigger: {
          trigger: stage.current,
          start: "top top",
          end: `+=${(n - 1) * (desktop ? 90 : 70) + 40}%`,
          pin: true,
          pinType: "fixed",
          pinSpacing: true,
          anticipatePin: 1,
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      });
      tl.to({}, { duration: LEAD })
        .to(state, { p: n - 1, duration: n - 1, ease: "none" })
        .to({}, { duration: TAIL });

      // Keyboard: tabbing to a link on a specimen that is not on screen yet
      // scrolls the pinned timeline to it, so focus never lands on something
      // hidden. Keyboard focus only; a mouse click must not jump the page.
      const host = root.current;
      const onFocusIn = (e: FocusEvent) => {
        const t = e.target as HTMLElement;
        const st = tl.scrollTrigger;
        if (!st || !t.matches(":focus-visible")) return;
        const i = levels.findIndex((el) => el.contains(t));
        if (i < 0) return;
        const at = (LEAD + i) / tl.duration();
        window.scrollTo(0, st.start + (st.end - st.start) * at);
      };
      host?.addEventListener("focusin", onFocusIn);
      render();

      // ── Living specimen: only the home level animates ──────────────────
      const m = { x: -1e4, y: -1e4, inside: false };
      let k = 0;
      let raf = 0;
      let visible = false;
      let star = -1;
      const t0 = performance.now();
      const loop = (now: number) => {
        raf = 0;
        if (!visible) return;
        const geo = geos[home];
        if (geo) {
          k += ((m.inside ? 1 : 0) - k) * 0.12;
          const s = Math.pow(Z, state.p - home);
          const ptr: Pointer = {
            x: geo.px + (m.x - geo.px) / s,
            y: geo.py + (m.y - geo.py) / s,
            k,
          };
          // Constellation: name the star under the cursor.
          const scene = scenes[home];
          star = scene.hit && m.inside ? scene.hit(ptr.x, ptr.y) : -1;
          const t = tip.current;
          if (t) {
            if (star >= 0) {
              t.textContent = names.current[star] ?? "";
              t.style.transform = `translate(${m.x + 14}px, ${m.y - 10}px)`;
              t.style.opacity = "1";
            } else t.style.opacity = "0";
          }
          sc.style.cursor = star >= 0 ? "pointer" : "";
          drawOne(home, STILL_T + home * 0.7 + (now - t0) / 1000, ptr);
        }
        raf = requestAnimationFrame(loop);
      };
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => {
          visible = self.isActive;
          thread.setActive("s4", self.isActive);
          if (visible && !raf) raf = requestAnimationFrame(loop);
        },
      });

      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        const r = sc.getBoundingClientRect();
        m.x = e.clientX - r.left;
        m.y = e.clientY - r.top;
        m.inside = m.x >= 0 && m.y >= 0 && m.x <= r.width && m.y <= r.height;
      };
      const onLeave = () => {
        m.inside = false;
      };
      // Mouse: the star under the cursor opens. Touch has no hover, so the
      // first tap names a star (the loop shows its label) and a second tap on
      // the same star opens it.
      let tapped = -1;
      const onClick = (e: MouseEvent) => {
        const type = (e as PointerEvent).pointerType;
        if (!type || type === "mouse") {
          if (star >= 0 && names.current[star]) window.open(repoUrl(names.current[star]), "_blank", "noopener");
          return;
        }
        const geo = geos[home];
        const scene = scenes[home];
        if (!geo || !scene?.hit) return;
        const r = sc.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        const s = Math.pow(Z, state.p - home);
        const i = scene.hit(geo.px + (x - geo.px) / s, geo.py + (y - geo.py) / s);
        if (i < 0) {
          tapped = -1;
          m.inside = false;
          return;
        }
        if (i === tapped && names.current[i]) {
          window.open(repoUrl(names.current[i]), "_blank", "noopener");
          return;
        }
        tapped = i;
        m.x = x;
        m.y = y;
        m.inside = true;
      };
      sc.addEventListener("pointermove", onMove);
      sc.addEventListener("pointerleave", onLeave);
      sc.addEventListener("click", onClick);

      // ── Thread leg: the dot is the crosshair centre ────────────────────
      const end = root.current?.querySelector<HTMLElement>("[data-lab-end]") ?? null;
      const arrive = ScrollTrigger.create({
        trigger: stage.current,
        start: "top bottom",
        end: "top top",
        invalidateOnRefresh: true,
      });
      thread.setLeg("s4", {
        order: 4,
        progress: () => arrive.progress,
        point: () => {
          const r = sc.getBoundingClientRect();
          const vp = { x: r.left + PF.x * r.width, y: r.top + PF.y * r.height };
          const t = smooth((state.p - (n - 2) - 0.45) / 0.5);
          if (t <= 0 || !end) return vp;
          const e = end.getBoundingClientRect();
          return {
            x: vp.x + (e.left + e.width / 2 - vp.x) * t,
            y: vp.y + (e.top + e.height / 2 - vp.y) * t,
          };
        },
      });

      return () => {
        host?.removeEventListener("focusin", onFocusIn);
        cancelAnimationFrame(raf);
        visible = false;
        ro.disconnect();
        mo.disconnect();
        sc.removeEventListener("pointermove", onMove);
        sc.removeEventListener("pointerleave", onLeave);
        sc.removeEventListener("click", onClick);
        sc.removeAttribute("data-mode");
        sc.style.cursor = "";
        thread.setLeg("s4", null);
        thread.setActive("s4", false);
        levels.forEach((el) => {
          el.removeAttribute("data-home");
          el.removeAttribute("style");
          el.querySelector<HTMLElement>("[data-level-text]")?.removeAttribute("style");
        });
      };
    },
    { scope: root, media: true },
  );

  const total = String(lab.experiments.length + 1).padStart(2, "0");

  return (
    <section ref={root} id="lab" aria-labelledby="lab-title" className="relative bg-void">
      <div ref={stage} className="relative flex min-h-dvh flex-col pt-24 md:pt-28">
        <div className="gutter">
          <div className="flex items-baseline justify-between rule-b pb-3">
            <h2 id="lab-title" className="eyebrow">
              {lab.index} <span className="text-chalk">/ {lab.title}</span>
            </h2>
            <span className="numeric text-label-sm text-ash tracking-eyebrow-wide">{lab.kicker}</span>
          </div>
        </div>

        <div ref={scope} className="lab-scope">
          {lab.experiments.map((x) => (
            <article key={x.name} data-level className="lab-level">
              <canvas data-scene={x.scene} aria-hidden="true" className="lab-canvas" />
              <div data-level-text className="lab-label">
                <CornerTicks />
                <span className="numeric text-label-sm text-signal tracking-eyebrow-wide">
                  {x.code} / {total}
                </span>
                <h3 className="font-display text-title font-semibold">{x.name}</h3>
                <p className="text-body text-slate">{x.line}</p>
                <span className="eyebrow">{x.tag}</span>
                <a
                  href={x.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  data-lenis-ignore
                  aria-label={`${x.name} on GitHub (opens in a new tab)`}
                  className="group mt-1 inline-flex items-center gap-1.5 eyebrow text-chalk transition-colors duration-[--duration-swift] ease-swift hover:text-signal"
                >
                  View on GitHub
                  <ArrowUpRight className="size-3" strokeWidth={1.5} aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}

          <article data-level className="lab-level">
            <canvas data-scene="constellation" aria-hidden="true" className="lab-canvas" />
            <div data-level-text className="lab-label">
              <CornerTicks />
              <span className="numeric text-label-sm text-signal tracking-eyebrow-wide">
                {lab.archive.code} / {total}
              </span>
              <h3 className="font-display text-title font-semibold">
                {lab.archive.title}
                {/* Where the thread dot comes to rest: the full stop. */}
                <span data-lab-end aria-hidden="true" className="ml-[0.14em] inline-block size-[10px]" />
              </h3>
              <p className="text-body text-slate">
                {String(archive.length).padStart(2, "0")} {lab.archive.line} <span className="on-mouse">{lab.archive.hint}</span>
                <span className="on-touch">{lab.archive.touchHint}</span>
              </p>
              <ul className="sr-only">
                {archive.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              <a
                href={lab.archive.href}
                target="_blank"
                rel="noreferrer noopener"
                data-lenis-ignore
                className="group mt-1 inline-flex h-10 items-center gap-2 rounded-full bg-signal px-4 text-[0.875rem] font-medium text-signal-contrast transition-transform duration-[--duration-swift] ease-swift hover:-translate-y-0.5"
              >
                Browse on GitHub
                <ArrowUpRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </a>
            </div>
          </article>

          <svg ref={hud} aria-hidden="true" className="lab-hud">
            <circle data-hud="ring" fill="none" />
            <path data-hud="ticks" fill="none" />
            <path data-hud="cross" fill="none" />
            <text data-hud="mag" textAnchor="end" />
            <text data-hud="field" textAnchor="end" />
          </svg>
          <span ref={tip} aria-hidden="true" className="lab-tip" />
        </div>
      </div>
    </section>
  );
}
