"use client";
// src/components/sections/Lab.tsx — S4: The Lab (infinite zoom)
//
// Experiments nested inside each other, like a picture of a picture. The
// stage pins; each level is a frame with a small window, and the next
// experiment sits in that window. Scrolling zooms through the window until
// it is the whole frame and the following experiment waits in its window.
//
// Geometry: every level is the same box with transform-origin at the
// vanishing point P. Level i is scaled by Z^(p - i), where p is the scroll
// position in levels, so level i+1 always lands exactly in level i's window
// (the window is the frame scaled by 1/Z about P). The thread dot sits on P,
// so it reads as diving through the dot.
//
// Without JS or with reduced motion the same markup is a plain list of
// frames. All text is server-rendered.

import { useEffect, useRef } from "react";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { useGSAPContext } from "@/hooks/useGSAPContext";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { lab } from "@/lib/content";
import { ARCHIVE_COUNT } from "@/lib/archive";
import { thread } from "@/lib/thread";
import { drawMotif, type MotifName } from "@/lib/labMotifs";

const Z = 4; // zoom factor between levels
const P_DESKTOP = { x: 0.72, y: 0.6 };
const P_MOBILE = { x: 0.5, y: 0.75 };
const LEAD = 0.25;
const TAIL = 0.4;

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};

function Motif({ name }: { name: MotifName }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const draw = () => drawMotif(c, name);
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(c);
    const mo = new MutationObserver(draw);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    void document.fonts?.ready.then(draw);
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, [name]);
  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 h-full w-full" />;
}

export default function Lab() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);

  useGSAPContext(
    (ctx) => {
      if (!ctx.conditions?.motion || !box.current) return;
      const levels = gsap.utils.toArray<HTMLElement>("[data-level]");
      const n = levels.length;
      if (!n) return;

      const P = ctx.conditions?.desktop ? P_DESKTOP : P_MOBILE;
      box.current.setAttribute("data-mode", "zoom");
      box.current.style.setProperty("--wx", `${P.x * (1 - 1 / Z) * 100}%`);
      box.current.style.setProperty("--wy", `${P.y * (1 - 1 / Z) * 100}%`);
      levels.forEach((el, i) => {
        el.style.transformOrigin = `${P.x * 100}% ${P.y * 100}%`;
        el.style.zIndex = String(i + 1);
      });

      const state = { p: 0 };
      let home = -1;
      const render = () => {
        const p = state.p;
        levels.forEach((el, i) => {
          const d = p - i;
          const s = Math.pow(Z, d);
          // Too small to see, or zoomed far past: skip painting.
          if (d < -2.2 || d > 0.95) {
            el.style.visibility = "hidden";
            return;
          }
          el.style.visibility = "visible";
          el.style.transform = `scale(${s})`;
          // A level fades as it zooms past the viewer.
          el.style.opacity = d > 0 ? String(1 - smooth((d - 0.3) / 0.5)) : "1";
          const text = el.querySelector<HTMLElement>("[data-level-text]");
          if (text) text.style.opacity = String(1 - clamp01(Math.abs(d) * 3.5));
          // The level waiting in the window gets a thin amber edge, so the
          // window reads as a way in. Gone before it grows large.
          el.toggleAttribute("data-next", d > -1.6 && d < -0.45);
        });
        const h = Math.max(0, Math.min(n - 1, Math.round(p)));
        if (h !== home) {
          home = h;
          levels.forEach((el, i) => el.toggleAttribute("data-home", i === h));
        }
      };

      const tl = gsap.timeline({
        onUpdate: render,
        scrollTrigger: {
          trigger: stage.current,
          start: "top top",
          end: `+=${(n - 1) * (ctx.conditions?.desktop ? 90 : 70) + 40}%`,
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
      render();

      // ── Thread leg: the dot is the vanishing point ─────────────────────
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
          const r = box.current?.getBoundingClientRect();
          if (!r) return null;
          const vp = { x: r.left + P.x * r.width, y: r.top + P.y * r.height };
          // The last level has no window, so in the second half of the final
          // zoom the dot leaves the vanishing point and settles as the full
          // stop after "Everything else". Live rect, so it rides the zoom.
          const t = smooth((state.p - (n - 2) - 0.45) / 0.5);
          if (t <= 0 || !end) return vp;
          const e = end.getBoundingClientRect();
          const ex = e.left + e.width / 2;
          const ey = e.top + e.height / 2;
          return { x: vp.x + (ex - vp.x) * t, y: vp.y + (ey - vp.y) * t };
        },
      });
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => thread.setActive("s4", self.isActive),
      });

      return () => {
        thread.setLeg("s4", null);
        thread.setActive("s4", false);
        box.current?.removeAttribute("data-mode");
        levels.forEach((el) => {
          el.removeAttribute("data-home");
          el.removeAttribute("data-next");
          el.removeAttribute("style");
        });
      };
    },
    { scope: root, media: true },
  );

  const count = lab.experiments.length + 1;

  return (
    <section ref={root} id="lab" aria-labelledby="lab-title" className="relative bg-void">
      <div ref={stage} className="relative flex min-h-dvh flex-col pt-24 pb-10 md:pt-28">
        <div className="gutter">
          <div className="flex items-baseline justify-between rule-b pb-3">
            <h2 id="lab-title" className="eyebrow">
              {lab.index} <span className="text-chalk">/ {lab.title}</span>
            </h2>
            <span className="numeric text-label-sm text-ash tracking-eyebrow-wide">{lab.kicker}</span>
          </div>
        </div>

        <div className="gutter flex flex-1 items-center justify-center py-8">
          <div ref={box} className="lab-box">
            {lab.experiments.map((x, i) => (
              <article key={x.name} data-level className="lab-level">
                <div className="lab-frame">
                  <div data-level-text className="lab-text">
                    <span className="numeric text-label text-ash tracking-eyebrow">
                      {String(i + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
                    </span>
                    <h3 className="font-display text-title font-semibold md:text-headline">{x.name}</h3>
                    <p className="text-body text-slate md:text-lead">{x.line}</p>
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
                  <div className="lab-visual">
                    {x.image ? (
                      <Image
                        src={x.image}
                        alt={x.imageAlt ?? ""}
                        fill
                        sizes="(min-width: 768px) 60vw, 90vw"
                        className="object-cover"
                        style={{ objectPosition: x.imagePosition ?? "center" }}
                      />
                    ) : x.motif ? (
                      <Motif name={x.motif} />
                    ) : null}
                  </div>
                </div>
              </article>
            ))}

            {/* Last level: everything else */}
            <article data-level className="lab-level">
              <div className="lab-frame">
                <div data-level-text className="lab-text">
                  <span className="numeric text-label text-ash tracking-eyebrow">
                    {String(count).padStart(2, "0")} / {String(count).padStart(2, "0")}
                  </span>
                  <h3 className="font-display text-title font-semibold md:text-headline">
                    {lab.archive.title}
                    {/* Where the thread dot comes to rest: the full stop. */}
                    <span data-lab-end aria-hidden="true" className="ml-[0.06em] inline-block size-[0.2em]" />
                  </h3>
                  <p className="text-body text-slate md:text-lead">
                    {ARCHIVE_COUNT} {lab.archive.line}
                  </p>
                  <a
                    href={lab.archive.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    data-lenis-ignore
                    className="group mt-1 inline-flex h-11 items-center gap-2 rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-signal-contrast transition-transform duration-[--duration-swift] ease-swift hover:-translate-y-0.5"
                  >
                    Browse on GitHub
                    <ArrowUpRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  </a>
                </div>
                <div className="lab-visual">
                  <ul aria-hidden="true" className="lab-repos">
                    {lab.archive.repos.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
