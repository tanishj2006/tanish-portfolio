"use client";
// src/components/sections/About.tsx — S5: About (the ID card on a lanyard)
//
// Left: who Tanish is, in plain words. Right: an ID card hanging from a
// lanyard. The lanyard is a small Verlet rope (no dependencies); the card
// hangs from its last point, swings into place when the section arrives, and
// can be grabbed, dragged and thrown. A click (or the Flip button) turns it
// over to show the stack. Hovering tilts it with the same warm-gold foil as
// the S3 cards.
//
// The amber thread dot arrives from the Lab and docks as the card's
// "Available" status light, so it swings with the card.
//
// Reduced motion: the card hangs still, flips without animation, no tilt.

import { useRef, useState } from "react";
import Image from "next/image";
import { RotateCcw } from "lucide-react";
import { useGSAPContext } from "@/hooks/useGSAPContext";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { about } from "@/lib/content";
import { ledger } from "@/lib/ledger";
import { thread } from "@/lib/thread";
import { sound } from "@/lib/sound";

const SEGMENTS = 12;
const HOLE_Y = 18; // px from the card's top edge to the lanyard hole
const MAX_TILT = 6;

/** A decorative barcode built from a string, so it is stable across renders. */
function Barcode({ value }: { value: string }) {
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  for (let i = 0; i < value.length * 2; i++) {
    const c = value.charCodeAt(i % value.length) + i * 7;
    const w = 1 + (c % 3);
    if (i % 2 === 0) bars.push({ x, w });
    x += w + 1 + ((c >> 2) % 2);
  }
  return (
    <svg viewBox={`0 0 ${x} 24`} preserveAspectRatio="none" className="h-7 w-full" aria-hidden="true">
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y={0} width={b.w} height={24} fill="currentColor" />
      ))}
    </svg>
  );
}

export default function About() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const strap = useRef<SVGPathElement>(null);
  const stitch = useRef<SVGPathElement>(null);
  const [flipped, setFlipped] = useState(false);

  useGSAPContext(
    (ctx) => {
      const st = stage.current;
      const cd = card.current;
      if (!st || !cd) return;
      const motion = !!ctx.conditions?.motion;
      const leds = gsap.utils.toArray<HTMLElement>("[data-id-led]");

      // ── Rope ─────────────────────────────────────────────────────────
      let W = 0;
      let H = 0;
      let seg = 0;
      const xs = new Float32Array(SEGMENTS + 1);
      const ys = new Float32Array(SEGMENTS + 1);
      const pxs = new Float32Array(SEGMENTS + 1);
      const pys = new Float32Array(SEGMENTS + 1);
      let angle = 0;

      const place = (swing: number) => {
        W = st.offsetWidth;
        H = st.offsetHeight;
        // Phones get a short rope so the card sits close to the copy above it.
        const len = W < 480 ? 84 : Math.max(110, Math.min(H * 0.3, 240));
        seg = len / SEGMENTS;
        for (let i = 0; i <= SEGMENTS; i++) {
          const a = swing * (i / SEGMENTS);
          xs[i] = pxs[i] = W / 2 + Math.sin(a) * seg * i;
          ys[i] = pys[i] = -4 + Math.cos(a) * seg * i;
        }
      };

      const draw = () => {
        // Rope as a smooth path through the points.
        let d = `M${xs[0]} ${ys[0]}`;
        for (let i = 1; i < SEGMENTS; i++) {
          const mx = (xs[i] + xs[i + 1]) / 2;
          const my = (ys[i] + ys[i + 1]) / 2;
          d += `Q${xs[i]} ${ys[i]} ${mx} ${my}`;
        }
        d += `L${xs[SEGMENTS]} ${ys[SEGMENTS]}`;
        strap.current?.setAttribute("d", d);
        stitch.current?.setAttribute("d", d);
        // The card hangs from the last point, turned along the last segment.
        const dx = xs[SEGMENTS] - xs[SEGMENTS - 2];
        const dy = ys[SEGMENTS] - ys[SEGMENTS - 2];
        // Turn along the rope, but never past ±35°, and ease into it.
        const target = Math.max(-0.61, Math.min(0.61, -Math.atan2(dx, dy)));
        angle += (target - angle) * 0.2;
        const cw = cd.offsetWidth;
        cd.style.transform = `translate(${xs[SEGMENTS] - cw / 2}px, ${ys[SEGMENTS] - HOLE_Y}px) rotate(${angle}rad)`;
      };

      const ro = new ResizeObserver(() => {
        place(0);
        angle = 0;
        draw();
      });
      ro.observe(st);
      place(0);
      draw();

      if (!motion) {
        leds.forEach((l) => l.setAttribute("data-lit", ""));
        return () => {
          ro.disconnect();
          leds.forEach((l) => l.removeAttribute("data-lit"));
        };
      }

      // ── Verlet ───────────────────────────────────────────────────────
      const drag = { on: false, x: 0, y: 0, ox: 0, oy: 0, sx: 0, sy: 0, t: 0, moved: false };
      const step = () => {
        for (let i = 1; i <= SEGMENTS; i++) {
          // Damped, and capped so a hard throw stays a swing, not a launch.
          const vx = Math.max(-14, Math.min(14, (xs[i] - pxs[i]) * 0.965));
          const vy = Math.max(-14, Math.min(14, (ys[i] - pys[i]) * 0.965));
          pxs[i] = xs[i];
          pys[i] = ys[i];
          xs[i] += vx;
          ys[i] += vy + (i === SEGMENTS ? 1.1 : 0.45);
        }
        if (drag.on) {
          // Never further than the lanyard reaches, or the rope stores the
          // stretch and flings the card on release.
          let tx = drag.x - drag.ox - W / 2;
          let ty = drag.y - drag.oy + 4;
          const reach = seg * SEGMENTS * 0.98;
          const d = Math.hypot(tx, ty);
          if (d > reach) {
            tx *= reach / d;
            ty *= reach / d;
          }
          // Never above the anchor: the card hangs, it doesn't loop over.
          ty = Math.max(ty, reach * 0.25);
          // Follow the cursor with a spring, not a hard pin: smooth, and the
          // release speed comes out gentle.
          xs[SEGMENTS] += (W / 2 + tx - xs[SEGMENTS]) * 0.18;
          ys[SEGMENTS] += (-4 + ty - ys[SEGMENTS]) * 0.18;
        }
        for (let k = 0; k < 14; k++) {
          for (let i = 0; i < SEGMENTS; i++) {
            const dx = xs[i + 1] - xs[i];
            const dy = ys[i + 1] - ys[i];
            const d = Math.hypot(dx, dy) || 1;
            const diff = (d - seg) / d;
            if (i === 0) {
              xs[1] -= dx * diff;
              ys[1] -= dy * diff;
            } else if (i + 1 === SEGMENTS && drag.on) {
              xs[i] += dx * diff;
              ys[i] += dy * diff;
            } else {
              // The card end is heavier, so it moves less.
              const wa = i + 1 === SEGMENTS ? 0.75 : 0.5;
              xs[i] += dx * diff * wa;
              ys[i] += dy * diff * wa;
              xs[i + 1] -= dx * diff * (1 - wa);
              ys[i + 1] -= dy * diff * (1 - wa);
            }
          }
          xs[0] = W / 2;
          ys[0] = -4;
        }
      };

      let raf = 0;
      let visible = false;
      let swung = false;
      const loop = () => {
        raf = 0;
        if (!visible) return;
        step();
        draw();
        raf = requestAnimationFrame(loop);
      };
      ScrollTrigger.create({
        trigger: st,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => {
          visible = self.isActive;
          if (visible && !swung) {
            // First arrival: start from the side and let it swing in.
            swung = true;
            place(0.95);
          }
          if (visible && !raf) raf = requestAnimationFrame(loop);
        },
        // Scrolling gives the card a little bounce.
        onUpdate: (self) => {
          const kick = Math.max(-1, Math.min(1, self.getVelocity() / 2500)) * 1.6;
          for (let i = 1; i <= SEGMENTS; i++) pys[i] += kick * (i / SEGMENTS);
        },
      });

      // ── Drag, throw, flip ────────────────────────────────────────────
      const local = (e: PointerEvent) => {
        const r = st.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };
      const onDown = (e: PointerEvent) => {
        if ((e.target as HTMLElement).closest("a")) return;
        const p = local(e);
        drag.on = true;
        drag.moved = false;
        drag.x = drag.sx = p.x;
        drag.y = drag.sy = p.y;
        drag.ox = p.x - xs[SEGMENTS];
        drag.oy = p.y - ys[SEGMENTS];
        drag.t = performance.now();
        try {
          cd.setPointerCapture(e.pointerId);
        } catch {
          // No active pointer (synthetic events): dragging still works.
        }
        cd.setAttribute("data-dragging", "");
      };
      const onMove = (e: PointerEvent) => {
        if (!drag.on) return;
        const p = local(e);
        drag.x = p.x;
        drag.y = p.y;
        if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 6) drag.moved = true;
      };
      const onUp = (e: PointerEvent) => {
        if (!drag.on) return;
        drag.on = false;
        cd.removeAttribute("data-dragging");
        if (cd.hasPointerCapture(e.pointerId)) cd.releasePointerCapture(e.pointerId);
        if (!drag.moved && performance.now() - drag.t < 400) {
          setFlipped((f) => !f);
          sound.flap();
        } else if (drag.moved) sound.clink();
      };
      // The browser took the gesture (a vertical swipe on a phone scrolls the
      // page): let go of the card, but never count it as a tap.
      const onCancel = (e: PointerEvent) => {
        if (!drag.on) return;
        drag.on = false;
        cd.removeAttribute("data-dragging");
        if (cd.hasPointerCapture(e.pointerId)) cd.releasePointerCapture(e.pointerId);
      };
      cd.addEventListener("pointerdown", onDown);
      cd.addEventListener("pointermove", onMove);
      cd.addEventListener("pointerup", onUp);
      cd.addEventListener("pointercancel", onCancel);

      // ── Tilt + foil on hover ─────────────────────────────────────────
      const t = tilt.current;
      const rx = t ? gsap.quickTo(t, "rotationX", { duration: 0.5, ease: "power3" }) : null;
      const ry = t ? gsap.quickTo(t, "rotationY", { duration: 0.5, ease: "power3" }) : null;
      const foils = gsap.utils.toArray<HTMLElement>(".id-foil");
      if (t) gsap.set(t, { transformPerspective: 900 });
      const onHover = (e: PointerEvent) => {
        if (e.pointerType !== "mouse" || drag.on || !t) return;
        const r = t.getBoundingClientRect();
        const nx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) - 0.5;
        const ny = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) - 0.5;
        ry?.(nx * 2 * MAX_TILT);
        rx?.(-ny * 2 * MAX_TILT);
        foils.forEach((f) => {
          f.style.backgroundPosition = `${(0.5 - nx) * 100}% ${(0.5 - ny) * 100}%, ${50 + nx * 70}% ${50 + ny * 70}%`;
          // Much subtler than S3: the photo's whites took it too far.
          f.style.opacity = "0.35";
        });
      };
      const onHoverOut = () => {
        rx?.(0);
        ry?.(0);
        foils.forEach((f) => (f.style.opacity = "0"));
      };
      cd.addEventListener("pointermove", onHover);
      cd.addEventListener("pointerleave", onHoverOut);

      // ── Thread leg: the dot becomes the "Available" light ─────────────
      // Stacked (phones): the card sits well below the copy, so the trip
      // ends when the card itself is on screen, not when the section top is.
      const stacked = window.innerWidth < 768;
      const arrive = ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        endTrigger: stacked ? st : root.current,
        end: stacked ? "center 60%" : "top 25%",
        invalidateOnRefresh: true,
      });
      let lit = false;
      const setLit = (on: boolean) => {
        if (on === lit) return;
        lit = on;
        leds.forEach((l) => l.toggleAttribute("data-lit", on));
      };
      thread.setLeg("s5", {
        order: 5,
        progress: () => arrive.progress,
        point: () => {
          // Whichever face is showing carries the light.
          const back = !!cd.querySelector(".id-flip[data-flipped]");
          const led = leds[back ? 1 : 0] ?? leds[0];
          if (!led) return null;
          const r = led.getBoundingClientRect();
          const docked = arrive.progress >= 1 && !thread.beyond(5);
          setLit(docked);
          return { x: r.left + r.width / 2, y: r.top + r.height / 2, docked };
        },
      });
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => thread.setActive("s5", self.isActive),
      });

      return () => {
        cancelAnimationFrame(raf);
        visible = false;
        ro.disconnect();
        cd.removeEventListener("pointerdown", onDown);
        cd.removeEventListener("pointermove", onMove);
        cd.removeEventListener("pointerup", onUp);
        cd.removeEventListener("pointercancel", onCancel);
        cd.removeEventListener("pointermove", onHover);
        cd.removeEventListener("pointerleave", onHoverOut);
        thread.setLeg("s5", null);
        thread.setActive("s5", false);
        setLit(false);
      };
    },
    { scope: root, media: true },
  );

  return (
    <section ref={root} id="about" aria-labelledby="about-title" className="relative bg-void">
      <div className="gutter pt-24 md:pt-28">
        <div className="flex items-baseline justify-between rule-b pb-3">
          <h2 id="about-title" className="eyebrow">
            {about.index} <span className="text-chalk">/ {about.title}</span>
          </h2>
          <span className="numeric text-label-sm text-ash tracking-eyebrow-wide">{about.kicker}</span>
        </div>
      </div>

      <div className="gutter grid items-center gap-6 pb-16 pt-12 md:grid-cols-12 md:gap-8 md:pb-32">
        {/* ── Text ───────────────────────────────────────────────────── */}
        <div className="flex flex-col items-start gap-7 md:col-span-6">
          <p className="font-display text-headline font-semibold tracking-editorial">
            {about.heading}
            <span className="text-signal">{about.headingAccent}</span>
          </p>
          <p className="measure text-lead text-slate">{about.body}</p>
          <ul className="flex flex-wrap gap-2">
            {about.facts.map((f) => (
              <li
                key={f}
                className="numeric rounded-full border border-rule px-3 py-1.5 text-label-sm text-ash tracking-eyebrow uppercase"
              >
                {f}
              </li>
            ))}
          </ul>
          <a
            href="#contact"
            className="inline-flex h-12 items-center rounded-full border border-rule-strong px-6 text-[0.9375rem] text-chalk transition-colors duration-[--duration-swift] ease-swift hover:border-signal"
          >
            Say hi
          </a>
        </div>

        {/* ── The lanyard ────────────────────────────────────────────── */}
        <div className="md:col-span-6">
          {/* Touch on the card stays native: a vertical swipe scrolls the page
              (pan-y) and cancels the drag instead of fighting Lenis. */}
          <div ref={stage} className="id-stage" data-lenis-prevent-touch>
            <svg aria-hidden="true" className="id-rope">
              <path ref={strap} className="id-strap" />
              <path ref={stitch} className="id-stitch" />
            </svg>

            <div ref={card} className="id-card">
              <div ref={tilt} className="id-tilt">
                <div className="id-flip" data-flipped={flipped || undefined}>
                  {/* Front */}
                  <div data-face="front" className="id-face">
                    <span aria-hidden="true" className="id-hole" />
                    <div className="flex items-baseline justify-between pt-5">
                      <span className="font-display text-[0.95rem] font-extrabold">
                        tanish<span className="text-signal">.</span>dev
                      </span>
                      <span className="numeric text-label-sm text-ash tracking-eyebrow">ID {about.card.id}</span>
                    </div>
                    <div className="id-photo">
                      <Image
                        src={about.photo}
                        alt="Tanish Jain"
                        width={520}
                        height={480}
                        sizes="260px"
                        draggable={false}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="font-display text-[1.35rem] font-bold leading-tight">TANISH JAIN</span>
                      <span className="numeric text-label-sm text-signal tracking-eyebrow-wide uppercase">
                        {about.card.role}
                      </span>
                    </div>
                    <dl className="id-rows">
                      <dt>BASE</dt>
                      <dd>{about.card.base}</dd>
                      <dt>REACH</dt>
                      <dd>{about.card.reach}</dd>
                    </dl>
                    <div className="mt-auto flex items-end justify-between gap-4">
                      <a
                        href="https://github.com/tanishj2006"
                        target="_blank"
                        rel="noreferrer noopener"
                        data-lenis-ignore
                        aria-label="GitHub profile (opens in a new tab)"
                        className="w-28 text-chalk/70 transition-colors hover:text-signal"
                      >
                        <Barcode value="tanishj2006" />
                      </a>
                      <span className="inline-flex items-center gap-2">
                        <span data-id-led aria-hidden="true" className="id-led" />
                        <span className="numeric text-label-sm text-chalk tracking-eyebrow">
                          {about.card.status.toUpperCase()}
                        </span>
                      </span>
                    </div>
                    <span aria-hidden="true" className="id-foil" />
                  </div>

                  {/* Back */}
                  <div data-face="back" className="id-face id-back">
                    <span aria-hidden="true" className="id-hole" />
                    <div className="flex items-baseline justify-between pt-5">
                      <span className="numeric text-label-sm text-signal tracking-eyebrow-wide">STACK</span>
                      <span className="numeric text-label-sm text-ash tracking-eyebrow">ID {about.card.id}</span>
                    </div>
                    <dl className="id-stack">
                      {ledger.map((row) => (
                        <div key={row.discipline}>
                          <dt>{row.discipline}</dt>
                          <dd>{row.technologies.join(" · ")}</dd>
                        </div>
                      ))}
                    </dl>
                    <div className="mt-auto flex items-center justify-between">
                      <span className="font-display text-[0.95rem] font-extrabold">
                        tanish<span className="text-signal">.</span>dev
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <span data-id-led aria-hidden="true" className="id-led" />
                        <span className="numeric text-label-sm text-chalk tracking-eyebrow">
                          {about.card.status.toUpperCase()}
                        </span>
                      </span>
                    </div>
                    <span aria-hidden="true" className="id-foil" />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setFlipped((f) => !f);
                sound.flap();
              }}
              className="id-hint numeric text-label-sm text-ash tracking-eyebrow-wide uppercase transition-colors hover:text-chalk"
            >
              <RotateCcw className="size-3" strokeWidth={1.5} aria-hidden="true" />
              {flipped ? (
                "Show the front"
              ) : (
                <>
                  <span className="on-mouse">Drag me · click to flip</span>
                  <span className="on-touch">Swing it · tap to flip</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
