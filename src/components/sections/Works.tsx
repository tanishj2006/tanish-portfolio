"use client";
// src/components/sections/Works.tsx — S3: Selected work
//
// Five projects as a deck of holo cards.
//
//   Desktop (motion)  the stage pins. Cards sit stacked on the right; each
//                     scroll step deals the front card off to the left and
//                     the next rises. The text column on the left swaps to
//                     the front card's project. The amber thread dot arrives
//                     from S2 and sits in the front card's "status light",
//                     hopping to each new card as it comes forward.
//   Hover             the front card tilts up to 8° toward the cursor and a
//                     warm gold foil sheen slides across it.
//   Click             the card grows to fill the screen and the case study
//                     opens underneath it (PageCurtain).
//   Mobile            no pin: a horizontal swipe deck with snapping.
//   Reduced motion    a plain vertical list, plain links.
//
// One DOM for every mode: each <article> holds its own text and card. In the
// pinned mode (data-mode="stack", set by JS) all articles share one grid
// cell, so their text overlaps on the left and their cards stack on the
// right. Without JS the same markup is a readable list. All text is
// server-rendered and every card is a real link.

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useGSAPContext } from "@/hooks/useGSAPContext";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { works, WORK_COUNT, workSummary } from "@/lib/works";
import { ARCHIVE_COUNT } from "@/lib/archive";
import { thread } from "@/lib/thread";
import { sound } from "@/lib/sound";
import { openCurtain } from "@/components/layout/PageCurtain";

const STACK_Y = 16; // px each card behind sits higher
const STACK_S = 0.045; // scale step per card behind
const LEAD = 0.3; // timeline: hold before the first deal
const TAIL = 0.6; // timeline: hold after the last deal
const MAX_TILT = 8;

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t: number) => t * t * (3 - 2 * t);

export default function Works({ archiveCount }: { archiveCount?: number }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const deck = useRef<HTMLDivElement>(null);
  const [swipe, setSwipe] = useState(0);
  const router = useRouter();
  const motionOk = useRef(false);

  useGSAPContext(
    (ctx) => {
      motionOk.current = !!ctx.conditions?.motion;
      if (!ctx.conditions?.motion || !ctx.conditions?.desktop) return;

      const items = gsap.utils.toArray<HTMLElement>("[data-work]");
      const cards = gsap.utils.toArray<HTMLElement>("[data-card]");
      const leds = gsap.utils.toArray<HTMLElement>("[data-led]");
      const n = cards.length;
      if (!n || !deck.current) return;

      deck.current.setAttribute("data-mode", "stack");

      // Rest positions: card j sits j places back in the stack.
      cards.forEach((card, j) => {
        gsap.set(card, {
          y: -j * STACK_Y,
          scale: 1 - j * STACK_S,
          opacity: j > 3 ? 0 : 1,
          transformOrigin: "50% 0%",
        });
      });

      let activeIdx = -1;
      const setActive = (i: number) => {
        if (i === activeIdx) return;
        // A card dealt off the deck (not the first placement on load).
        if (activeIdx >= 0) sound.whoosh();
        activeIdx = i;
        items.forEach((el, j) => el.toggleAttribute("data-active", j === i));
      };
      setActive(0);

      const tl = gsap.timeline({
        defaults: { duration: 1 },
        onUpdate: () => {
          const seg = tl.time() - LEAD;
          setActive(Math.max(0, Math.min(n - 1, Math.floor(seg + 0.5))));
        },
        scrollTrigger: {
          trigger: stage.current,
          start: "top top",
          end: `+=${(n - 1) * 80 + 60}%`,
          pin: true,
          pinType: "fixed",
          pinSpacing: true,
          anticipatePin: 1,
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      });
      tl.to({}, { duration: LEAD }, 0);
      for (let k = 0; k < n - 1; k++) {
        const at = LEAD + k;
        tl.to(
          cards[k],
          { xPercent: -125, yPercent: 10, rotation: -9, opacity: 0, ease: "power2.in" },
          at,
        );
        for (let j = k + 1; j < n; j++) {
          const back = j - k - 1;
          tl.to(
            cards[j],
            { y: -back * STACK_Y, scale: 1 - back * STACK_S, opacity: back > 3 ? 0 : 1, ease: "power2.inOut" },
            at,
          );
        }
      }
      tl.to({}, { duration: TAIL });

      // Keyboard: tabbing to a link on a project that is not on screen yet
      // scrolls the pinned timeline to it, so focus never lands on something
      // hidden. Keyboard focus only; a mouse click must not jump the page.
      const host = root.current;
      const onFocusIn = (e: FocusEvent) => {
        const t = e.target as HTMLElement;
        const st = tl.scrollTrigger;
        if (!st || !t.matches(":focus-visible")) return;
        const i = items.findIndex((el) => el.contains(t));
        if (i < 0) return;
        const at = (LEAD + i) / tl.duration();
        window.scrollTo(0, st.start + (st.end - st.start) * at);
      };
      host?.addEventListener("focusin", onFocusIn);

      // ── Thread leg: from the S2 line to the front card's status light ──
      // Where card i's light sits when that card is at the front, from
      // layout boxes (offsets ignore transforms, so tilt and the deal never
      // skew it).
      const slot = (i: number) => {
        const s = stage.current?.getBoundingClientRect();
        const led = leds[i];
        if (!s || !led) return null;
        let x = led.offsetLeft + led.offsetWidth / 2;
        let y = led.offsetTop + led.offsetHeight / 2;
        let el: HTMLElement | null = led.offsetParent as HTMLElement | null;
        while (el && el !== stage.current) {
          x += el.offsetLeft;
          y += el.offsetTop;
          el = el.offsetParent as HTMLElement | null;
        }
        return { x: s.left + x, y: s.top + y };
      };

      const arrive = ScrollTrigger.create({
        trigger: stage.current,
        start: "top bottom",
        end: "top top",
        invalidateOnRefresh: true,
      });

      // At rest the dot "docks": the card's own light switches on instead,
      // so it tilts with the card. The floating dot is only used to travel.
      let lit = -1;
      const light = (i: number) => {
        if (i === lit) return;
        if (lit >= 0) leds[lit]?.removeAttribute("data-lit");
        lit = i;
        if (i >= 0) leds[i]?.setAttribute("data-lit", "");
      };
      const dock = (i: number) => {
        const p = slot(i);
        // Docked only while the dot is here, not once it has moved on to S4.
        const docked = arrive.progress >= 1 && !thread.beyond(3);
        light(docked ? i : -1);
        return p ? { ...p, docked } : null;
      };

      thread.setLeg("s3", {
        order: 3,
        progress: () => arrive.progress,
        point: () => {
          const seg = tl.time() - LEAD;
          if (seg <= 0) return dock(0);
          if (seg >= n - 1) return dock(n - 1);
          const k = Math.floor(seg);
          const f = seg - k;
          if (f < 0.01) return dock(k);
          if (f > 0.99) return dock(k + 1);
          light(-1);
          const from = slot(k);
          const to = slot(k + 1);
          if (!from || !to) return from ?? to;
          // Hop: up off the departing card, down onto the arriving one.
          const e = smooth(f);
          return {
            x: from.x + (to.x - from.x) * e,
            y: from.y + (to.y - from.y) * e - Math.sin(Math.PI * f) * 44,
          };
        },
      });
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => thread.setActive("s3", self.isActive),
      });

      // ── Tilt + foil on the front card ─────────────────────────────────
      const tilts = gsap.utils.toArray<HTMLElement>("[data-tilt]");
      const quick = tilts.map((t) => ({
        rx: gsap.quickTo(t, "rotationX", { duration: 0.5, ease: "power3" }),
        ry: gsap.quickTo(t, "rotationY", { duration: 0.5, ease: "power3" }),
      }));
      tilts.forEach((t) => gsap.set(t, { transformPerspective: 900 }));
      const foils = tilts.map((t) => t.querySelector<HTMLElement>(".work-foil"));
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        const t = e.currentTarget as HTMLElement;
        const i = tilts.indexOf(t);
        const r = t.getBoundingClientRect();
        const nx = clamp01((e.clientX - r.left) / r.width) - 0.5;
        const ny = clamp01((e.clientY - r.top) / r.height) - 0.5;
        quick[i].ry(nx * 2 * MAX_TILT);
        quick[i].rx(-ny * 2 * MAX_TILT);
        const foil = foils[i];
        if (foil) {
          // Layer 1 (glare, 200% wide): position (1 - cursor) puts its centre
          // under the cursor. Layer 2: the sheen band slides with the tilt.
          foil.style.backgroundPosition = `${(0.5 - nx) * 100}% ${(0.5 - ny) * 100}%, ${50 + nx * 70}% ${50 + ny * 70}%`;
          foil.style.opacity = "1";
        }
      };
      const onLeave = (e: PointerEvent) => {
        const t = e.currentTarget as HTMLElement;
        const i = tilts.indexOf(t);
        quick[i].rx(0);
        quick[i].ry(0);
        const foil = foils[i];
        if (foil) foil.style.opacity = "0";
      };
      tilts.forEach((t) => {
        t.addEventListener("pointermove", onMove);
        t.addEventListener("pointerleave", onLeave);
      });

      return () => {
        host?.removeEventListener("focusin", onFocusIn);
        thread.setLeg("s3", null);
        thread.setActive("s3", false);
        light(-1);
        tilts.forEach((t) => {
          t.removeEventListener("pointermove", onMove);
          t.removeEventListener("pointerleave", onLeave);
        });
        deck.current?.removeAttribute("data-mode");
        items.forEach((el) => el.removeAttribute("data-active"));
      };
    },
    { scope: root, media: true },
  );

  const onCardClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string, src?: string) => {
    if (!motionOk.current || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    router.prefetch(href);
    void openCurtain({ rect, src }).then(() => router.push(href));
  };

  return (
    <section ref={root} id="work" aria-labelledby="work-title" className="relative bg-void">
      <div ref={stage} className="relative flex min-h-dvh flex-col pt-24 pb-10 md:pt-28">
        {/* ── Header ──────────────────────────────────────────────────── */}
        <div className="gutter">
          <div className="flex items-baseline justify-between rule-b pb-3">
            <h2 id="work-title" className="eyebrow">
              03 <span className="text-chalk">/ Selected work</span>
            </h2>
            <span className="numeric text-label-sm text-ash tracking-eyebrow-wide">
              {WORK_COUNT} PROJECTS
            </span>
          </div>
        </div>

        {/* ── The deck ────────────────────────────────────────────────── */}
        <div
          ref={deck}
          className="work-deck gutter flex-1"
          // Phones: sideways swipes scroll the deck natively; Lenis keeps
          // vertical ones.
          data-lenis-prevent-horizontal
          onScroll={(e) => {
            const el = e.currentTarget;
            const item = el.querySelector<HTMLElement>("[data-work]");
            if (!item) return;
            const step = item.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0");
            setSwipe(Math.max(0, Math.min(works.length - 1, Math.round(el.scrollLeft / step))));
          }}
        >
          {works.map((work, i) => {
            const index = String(i + 1).padStart(2, "0");
            const href = `/work/${work.id}`;
            return (
              <article
                key={work.id}
                data-work
                className="work-item"
                style={{ zIndex: works.length - i }}
              >
                {/* Text */}
                <div className="work-text">
                  <span aria-hidden="true" className="font-display text-display leading-none text-chalk/10">
                    {index}
                  </span>
                  <span className="numeric text-label text-ash tracking-eyebrow">
                    {index} {"//"} {WORK_COUNT} · {work.year}
                  </span>
                  <h3 className="font-display text-headline font-semibold tracking-editorial">
                    {work.title}
                  </h3>
                  <span className="eyebrow text-slate">{work.category}</span>
                  <p className="measure text-lead text-slate">{workSummary(work)}</p>
                  <ul className="flex flex-wrap gap-2" aria-label="Built with">
                    {work.stack.slice(0, 4).map((tech) => (
                      <li
                        key={tech}
                        className="numeric rounded-full border border-rule px-3 py-1.5 text-label-sm text-ash tracking-eyebrow uppercase"
                      >
                        {tech}
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1">
                    <Link
                      href={href}
                      onClick={(e) => onCardClick(e, href, work.image)}
                      aria-label={`Open case study: ${work.title}`}
                      className="group inline-flex h-11 items-center gap-2 rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-signal-contrast transition-transform duration-[--duration-swift] ease-swift hover:-translate-y-0.5"
                    >
                      Open case study
                      <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    </Link>
                    {work.live && <ExtLink href={work.live} label="Live site" title={work.title} />}
                    {work.source && <ExtLink href={work.source} label="Source" title={work.title} />}
                  </div>
                </div>

                {/* Card */}
                <div className="work-card-slot">
                  <div data-card className="work-card">
                    <Link
                      href={href}
                      data-tilt
                      onClick={(e) => onCardClick(e, href, work.image)}
                      aria-label={`Open case study: ${work.title}`}
                      className="work-card-tilt"
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-void">
                        {work.image && (
                          <Image
                            src={work.image}
                            alt={work.imageAlt ?? `${work.title} interface`}
                            fill
                            sizes="(min-width: 768px) 55vw, 86vw"
                            className="object-cover object-top"
                          />
                        )}
                      </div>
                      <div className="flex items-baseline justify-between gap-4 px-1 pt-3">
                        <span className="numeric truncate text-label text-chalk tracking-eyebrow uppercase">
                          {work.title}
                        </span>
                        <span className="numeric text-label-sm text-ash tracking-eyebrow-wide">
                          {index} / {work.year}
                        </span>
                      </div>
                      <span data-led aria-hidden="true" className="work-led" />
                      <span aria-hidden="true" className="work-foil" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Mobile only: the deck is a sideways swipe row there. */}
        <div className="work-swipe gutter" aria-hidden="true">
          <span className="numeric text-label-sm text-ash tracking-eyebrow-wide">SWIPE →</span>
          <span className="flex items-center gap-1.5">
            {works.map((w, i) => (
              <span key={w.id} className="work-swipe-dot" data-on={i === swipe || undefined} />
            ))}
          </span>
        </div>
      </div>

      {/* ── Archive link ──────────────────────────────────────────────── */}
      <div className="gutter pb-20 md:pb-24">
        <Link
          href="/work"
          className="group flex flex-col gap-3 rounded-2xl border border-rule px-6 py-6 transition-colors duration-[--duration-swift] ease-swift hover:border-signal sm:flex-row sm:items-center sm:justify-between md:px-8"
        >
          <span className="inline-flex items-center gap-2.5 eyebrow text-chalk">
            All projects and experiments
            <ArrowUpRight
              className="size-3.5 transition-transform duration-[--duration-swift] ease-editorial group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </span>
          <span className="numeric text-label text-ash tracking-eyebrow">
            {WORK_COUNT} FEATURED / {archiveCount ? String(archiveCount).padStart(2, "0") : ARCHIVE_COUNT} TOTAL
          </span>
        </Link>
      </div>
    </section>
  );
}

function ExtLink({ href, label, title }: { href: string; label: string; title: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      aria-label={`${label}: ${title} (opens in a new tab)`}
      data-lenis-ignore
      className="group inline-flex items-center gap-1.5 eyebrow text-chalk transition-colors duration-[--duration-swift] ease-swift hover:text-signal"
    >
      {label}
      <ArrowUpRight
        className="size-3 transition-transform duration-[--duration-swift] ease-editorial group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        strokeWidth={1.5}
        aria-hidden="true"
      />
    </a>
  );
}
