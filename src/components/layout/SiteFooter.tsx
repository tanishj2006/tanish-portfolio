"use client";
// src/components/layout/SiteFooter.tsx — shared footer
//
// The dotted tanish.dev wordmark and the ©/tagline/back-to-top row, used by
// the home page's Contact section and by every inner page. Inner pages also
// pass `cta` for a compact contact strip above it, since they have no
// Contact section of their own.

import Link from "next/link";
import { ArrowRight, ArrowUp, Mail, MessageCircle } from "lucide-react";
import { openPalette } from "@/lib/ui";
import { useIsMac } from "@/hooks/useIsMac";
import { contact, outro } from "@/lib/content";
import { useSmoothScroll } from "@/components/providers/SmoothScroll";
import DotWordmark from "@/components/ui/DotWordmark";

export function whatsappHref() {
  return `https://wa.me/${contact.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(contact.whatsappText)}`;
}

export default function SiteFooter({ cta = false }: { cta?: boolean }) {
  const { scrollTo } = useSmoothScroll();
  const mod = useIsMac() ? "⌘" : "Ctrl ";

  return (
    <footer className="rule-t">
      {cta && (
        <div className="gutter flex flex-col gap-8 rule-b py-14 md:flex-row md:items-end md:justify-between md:py-20">
          <p className="font-display text-headline font-semibold tracking-editorial">
            {contact.headline[0]}
            <br />
            {contact.headline[1].replace(/\.$/, "")}
            <span className="text-signal">.</span>
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a href={`mailto:${outro.email}`} className="pill pill-primary">
              <Mail className="size-4" strokeWidth={1.75} aria-hidden="true" />
              Email me
            </a>
            <a
              href={whatsappHref()}
              target="_blank"
              rel="noreferrer noopener"
              data-lenis-ignore
              className="pill"
            >
              <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden="true" />
              WhatsApp
            </a>
            <Link href="/#contact" className="group inline-flex items-center gap-2 eyebrow text-ash transition-colors hover:text-signal">
              Estimate my idea
              <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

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
        <span className="flex items-center gap-6">
          {/* Mouse-and-keyboard screens only: phones have no ⌘K. */}
          <button
            type="button"
            onClick={openPalette}
            className="on-mouse hidden eyebrow text-ash transition-colors hover:text-signal md:inline"
          >
            Press <kbd className="palette-kbd">{mod}K</kbd> to jump anywhere
          </button>
          <button
            type="button"
            onClick={() => scrollTo(0)}
            className="group inline-flex items-center gap-2 eyebrow text-ash transition-colors hover:text-signal"
          >
            Back to top
            <ArrowUp className="size-3 transition-transform group-hover:-translate-y-0.5" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </span>
      </div>
    </footer>
  );
}
