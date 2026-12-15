"use client";
// src/components/sections/Contact.tsx — S7: Contact + footer
//
//   Headline   "Got something to build? / Let's talk." masked line reveal.
//   Actions    Email, Copy email, WhatsApp: magnetic pills (they lean toward
//              the cursor; off under reduced motion).
//   Thread     the amber dot's last stop: it leaves the ID card and settles as
//              the pulsing availability light here.
//   Estimator  "How long would your idea take?" → fills the form below.
//   Form       InquiryForm (Web3Forms), prefilled by the estimator.
//   Footer     a giant dotted "tanish.dev" that scatters on hover, then a
//              quiet row: ©, tagline (swaps with the theme), back to top,
//              theme switch.

import { useEffect, useRef, useState } from "react";
import { ArrowUp, ArrowUpRight, Check, Copy, Mail, MessageCircle } from "lucide-react";
import { useGSAPContext } from "@/hooks/useGSAPContext";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { contact, outro, socials } from "@/lib/content";
import { thread } from "@/lib/thread";
import { useSmoothScroll } from "@/components/providers/SmoothScroll";
import InquiryForm from "@/components/ui/InquiryForm";
import Estimator from "@/components/ui/Estimator";
import DotWordmark from "@/components/ui/DotWordmark";
import ThemeToggle from "@/components/ui/ThemeToggle";

const MAGNET = 0.32;

export default function Contact() {
  const root = useRef<HTMLElement>(null);
  const led = useRef<HTMLSpanElement>(null);
  const { scrollTo } = useSmoothScroll();
  const [copied, setCopied] = useState(false);

  // The estimator's "Ask for a quote" scrolls here (the form reads the same
  // event and fills itself in).
  useEffect(() => {
    const go = () => scrollTo("#inquiry", { offset: -96 });
    window.addEventListener("tj:quote", go);
    return () => window.removeEventListener("tj:quote", go);
  }, [scrollTo]);

  useGSAPContext(
    (ctx) => {
      const lines = gsap.utils.toArray<HTMLElement>("[data-contact-line]");
      if (!ctx.conditions?.motion) {
        gsap.set(lines, { yPercent: 0, y: 0 });
        led.current?.setAttribute("data-lit", "");
        return () => led.current?.removeAttribute("data-lit");
      }

      gsap.fromTo(
        lines,
        // y: 0 too: GSAP reads the inline translateY(115%) as pixels otherwise,
        // and the line stops part-way.
        { yPercent: 115, y: 0 },
        {
          yPercent: 0,
          y: 0,
          duration: 1.1,
          stagger: 0.09,
          ease: "expo.out",
          scrollTrigger: { trigger: root.current, start: "top 70%", once: true },
        },
      );

      // ── Magnetic pills ───────────────────────────────────────────────
      const pills = gsap.utils.toArray<HTMLElement>("[data-magnetic]");
      const handlers = pills.map((el) => {
        const qx = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3" });
        const qy = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3" });
        const move = (e: PointerEvent) => {
          if (e.pointerType !== "mouse") return;
          const r = el.getBoundingClientRect();
          qx((e.clientX - (r.left + r.width / 2)) * MAGNET);
          qy((e.clientY - (r.top + r.height / 2)) * MAGNET);
        };
        const leave = () => {
          qx(0);
          qy(0);
        };
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", leave);
        return { el, move, leave };
      });

      // ── Thread: the last leg ─────────────────────────────────────────
      const arrive = ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "top 30%",
        invalidateOnRefresh: true,
      });
      let lit = false;
      thread.setLeg("s7", {
        order: 7,
        progress: () => arrive.progress,
        point: () => {
          const l = led.current;
          if (!l) return null;
          const r = l.getBoundingClientRect();
          const docked = arrive.progress >= 1;
          if (docked !== lit) {
            lit = docked;
            l.toggleAttribute("data-lit", docked);
          }
          return { x: r.left + r.width / 2, y: r.top + r.height / 2, docked };
        },
      });
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => thread.setActive("s7", self.isActive),
      });

      return () => {
        handlers.forEach(({ el, move, leave }) => {
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerleave", leave);
        });
        thread.setLeg("s7", null);
        thread.setActive("s7", false);
        led.current?.removeAttribute("data-lit");
      };
    },
    { scope: root, media: true },
  );

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(outro.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be blocked; the Email button still works.
    }
  }

  const wa = `https://wa.me/${contact.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(contact.whatsappText)}`;

  return (
    <section ref={root} id="contact" aria-labelledby="contact-title" className="relative bg-void">
      <noscript>
        <style>{`[data-contact-line]{transform:none!important}`}</style>
      </noscript>

      <div className="gutter pt-24 md:pt-28">
        <div className="flex items-baseline justify-between rule-b pb-3">
          <span className="eyebrow">
            {contact.index} <span className="text-chalk">/ {contact.title}</span>
          </span>
          <span className="numeric text-label-sm text-ash tracking-eyebrow-wide">{contact.kicker}</span>
        </div>
      </div>

      {/* ── Headline + actions ─────────────────────────────────────── */}
      <div className="gutter pt-16 pb-16 md:pt-24 md:pb-20">
        <h2 id="contact-title" className="font-display text-display font-semibold tracking-brutal">
          {contact.headline.map((line, i) => (
            <span key={line} className="line-clip">
              <span data-contact-line className="block" style={{ transform: "translateY(115%)" }}>
                {i === contact.headline.length - 1 ? (
                  <>
                    {line.replace(/\.$/, "")}
                    <span className="text-signal">.</span>
                  </>
                ) : (
                  line
                )}
              </span>
            </span>
          ))}
        </h2>

        <div className="mt-10 flex flex-col gap-8 md:mt-14 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-6">
            <p className="inline-flex items-center gap-3 text-body text-slate">
              <span ref={led} aria-hidden="true" className="contact-led" />
              {contact.availability}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <a data-magnetic href={`mailto:${outro.email}`} className="pill pill-primary">
                <Mail className="size-4" strokeWidth={1.75} aria-hidden="true" />
                Email me
              </a>
              <button data-magnetic type="button" onClick={copyEmail} className="pill">
                {copied ? (
                  <Check className="size-4 text-signal" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Copy className="size-4" strokeWidth={1.5} aria-hidden="true" />
                )}
                <span aria-live="polite">{copied ? "Copied" : outro.email}</span>
              </button>
              <a data-magnetic href={wa} target="_blank" rel="noreferrer noopener" data-lenis-ignore className="pill">
                <MessageCircle className="size-4" strokeWidth={1.5} aria-hidden="true" />
                WhatsApp
              </a>
            </div>
          </div>

          <ul className="flex flex-col md:min-w-[16rem]">
            {socials.map((s) => (
              <li key={s.label}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  data-lenis-ignore
                  className="group flex items-baseline justify-between gap-6 rule-b py-3 eyebrow text-chalk transition-colors hover:text-signal"
                >
                  {s.label}
                  <span className="inline-flex items-center gap-1.5 text-ash group-hover:text-signal">
                    @{s.handle}
                    <ArrowUpRight className="size-3" strokeWidth={1.5} aria-hidden="true" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── Estimator + form ───────────────────────────────────────── */}
      <div className="gutter grid gap-14 rule-t pt-14 pb-20 md:pt-20 md:pb-28 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <Estimator />
        </div>
        <div id="inquiry" className="flex flex-col gap-6 lg:col-span-5">
          <span className="eyebrow text-signal">SEND A MESSAGE</span>
          <InquiryForm />
        </div>
      </div>

      {/* ── Footer ─────────────────────────────────────────────────── */}
      <footer className="rule-t">
        <div className="gutter pt-10 md:pt-14">
          <DotWordmark text="tanish.dev" />
        </div>
        <div className="gutter flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
          <span className="numeric text-label text-ash tracking-eyebrow uppercase">
            <span suppressHydrationWarning>© {new Date().getFullYear()}</span> Tanish Jain
          </span>
          <span className="eyebrow">
            <span className="tagline-night">Built after dark in Mumbai</span>
            <span className="tagline-day">Built in daylight in Mumbai</span>
          </span>
          <span className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => scrollTo(0)}
              className="group inline-flex items-center gap-2 eyebrow text-ash transition-colors hover:text-signal"
            >
              Back to top
              <ArrowUp className="size-3 transition-transform group-hover:-translate-y-0.5" strokeWidth={1.5} aria-hidden="true" />
            </button>
            <ThemeToggle />
          </span>
        </div>
      </footer>
    </section>
  );
}
