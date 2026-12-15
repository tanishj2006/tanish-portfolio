// src/app/work/[slug]/page.tsx
//
// One page per featured work. Four static routes, prerendered from works.ts.
//
// Why these exist at all: Act III is a single scroll-jacked deck on "/", so
// every project shares one URL, one title and one canonical. A crawler has
// nowhere to send someone searching for "Jay Laxmi Light House" except the
// home page, and an answer engine has no document whose subject is that one
// project. These give each work an addressable page with its own title,
// description and canonical, and nothing else changes about the deck.
//
// v3 layout: shared nav, the screenshot the S3 curtain grows into, a facts
// strip, the story in three parts (lib/caseStudies.ts), extra screens, the
// next project (opens with the same curtain), and the shared footer.

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";

import { getWork, works, workSlugs, WORK_COUNT } from "@/lib/works";
import { getCaseStudy } from "@/lib/caseStudies";
import { SITE } from "@/lib/site";
import NavBar from "@/components/ui/NavBar";
import SiteFooter from "@/components/layout/SiteFooter";
import Reveal from "@/components/case/Reveal";
import CurtainLink from "@/components/case/CurtainLink";

type Params = { params: Promise<{ slug: string }> };

/** Prerenders every case at build time; anything else is a 404, not a render. */
export function generateStaticParams() {
  return workSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const work = getWork(slug);
  if (!work) return {};

  // The narrative runs long on some entries and a description over ~160
  // characters is simply truncated in a result. Cut on a sentence boundary
  // rather than mid-word.
  const description = truncate(work.narrative, 155);
  const url = `/work/${work.id}`;

  return {
    title: work.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: `${work.title} | ${SITE.name}`,
      description,
      url,
    },
    twitter: { title: `${work.title} | ${SITE.name}`, description },
  };
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const stop = cut.lastIndexOf(". ");
  if (stop > max * 0.5) return cut.slice(0, stop + 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}...`;
}

export default async function WorkPage({ params }: Params) {
  const { slug } = await params;
  const work = getWork(slug);
  const cs = getCaseStudy(slug);
  if (!work || !cs) notFound();

  const at = works.findIndex((w) => w.id === work.id);
  const index = String(at + 1).padStart(2, "0");
  const next = works[(at + 1) % works.length];

  return (
    <>
      <NavBar base="/" current="work" />
      <main className="pt-[var(--nav-h)]">
        {/* ── Crumb ──────────────────────────────────────────────────── */}
        <div className="gutter flex items-baseline justify-between rule-b pt-8 pb-3 md:pt-10">
          <Link
            href="/work"
            className="group inline-flex items-center gap-2 eyebrow text-chalk transition-colors hover:text-signal"
          >
            <ArrowLeft className="size-3 transition-transform group-hover:-translate-x-0.5" strokeWidth={1.5} aria-hidden="true" />
            All work
          </Link>
          <span className="numeric text-label-sm text-ash tracking-eyebrow-wide">
            CASE {index} {"//"} {WORK_COUNT}
          </span>
        </div>

        {/* ── Opening: the screenshot the curtain grew into ──────────── */}
        <section className="gutter pt-8 md:pt-10">
          {work.image && (
            <figure className="case-frame">
              <span aria-hidden="true" className="work-led" data-lit={work.live ? "" : undefined} />
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-void">
                <Image
                  src={work.image}
                  alt={work.imageAlt ?? `${work.title} interface`}
                  fill
                  sizes="(min-width: 1280px) 1200px, 100vw"
                  priority
                  className="object-cover object-top"
                />
              </div>
              <figcaption className="flex items-baseline justify-between px-1 pt-3 numeric text-label-sm text-ash tracking-eyebrow-wide uppercase">
                <span className="text-chalk">{work.title}</span>
                <span>
                  {index} / {work.year}
                </span>
              </figcaption>
            </figure>
          )}

          <div className="grid gap-8 pt-12 pb-14 md:pt-16 md:pb-20 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col gap-4 lg:col-span-7">
              <span className="eyebrow text-signal">{cs.kind}</span>
              <h1 className="font-display text-headline font-semibold tracking-editorial md:text-[clamp(3rem,6vw,5.5rem)] md:leading-[0.95]">
                {work.title}
                <span className="text-signal">.</span>
              </h1>
            </div>
            <p className="measure self-end text-lead text-slate lg:col-span-5">{work.narrative}</p>
          </div>
        </section>

        {/* ── Facts ──────────────────────────────────────────────────── */}
        <dl className="gutter grid grid-cols-2 gap-x-6 gap-y-8 rule-t rule-b py-8 md:grid-cols-4">
          <Fact label="Role">{cs.role}</Fact>
          <Fact label="Year">{work.year}</Fact>
          <Fact label="Built with">{work.stack.slice(0, 4).join(" · ")}</Fact>
          <Fact label="Links">
            <span className="flex flex-col gap-2">
              {work.live && <ExternalRow href={work.live} label="Visit live site" live />}
              {work.source && <ExternalRow href={work.source} label="Source on GitHub" />}
              {!work.live && !work.source && <span className="text-ash">Private</span>}
            </span>
          </Fact>
        </dl>

        {/* ── Story ──────────────────────────────────────────────────── */}
        <section aria-label="The story" className="gutter flex flex-col">
          <StoryRow n="01" title="The problem">
            <p className="text-lead text-chalk">{cs.story.problem}</p>
          </StoryRow>
          <StoryRow n="02" title="What I built">
            <ul className="flex flex-col gap-4">
              {cs.story.built.map((b) => (
                <li key={b} className="case-point text-lead text-slate">
                  {b}
                </li>
              ))}
            </ul>
          </StoryRow>
          <StoryRow n="03" title="What changed">
            <p className="text-lead text-chalk">{cs.story.changed}</p>
          </StoryRow>
        </section>

        {/* ── More screens ───────────────────────────────────────────── */}
        {cs.gallery.length > 0 && (
          <section aria-label="More screens" className="gutter flex flex-col gap-10 pt-6 pb-20 md:gap-16 md:pb-28">
            {cs.gallery.map((g, i) => (
              <Reveal key={g.src} className={`case-shot ${i % 2 ? "md:ml-auto" : ""}`}>
                <figure className="case-frame">
                  <div className="relative aspect-[1400/788] w-full overflow-hidden rounded-xl bg-void">
                    <Image src={g.src} alt={g.alt} fill sizes="(min-width: 1024px) 80vw, 100vw" className="object-cover object-top" />
                  </div>
                  <figcaption className="px-1 pt-3 numeric text-label-sm text-ash tracking-eyebrow-wide uppercase">
                    Screen {String(i + 1).padStart(2, "0")}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </section>
        )}

        {/* ── Next project ───────────────────────────────────────────── */}
        <section aria-label="Next project" className="rule-t">
          <CurtainLink
            href={`/work/${next.id}`}
            src={next.image}
            aria-label={`Next project: ${next.title}`}
            className="case-next group gutter grid items-center gap-8 py-14 md:grid-cols-12 md:py-20"
          >
            <span className="flex flex-col gap-4 md:col-span-7">
              <span className="eyebrow">Next project</span>
              <span className="font-display text-headline font-semibold tracking-editorial transition-colors group-hover:text-signal">
                {next.title}
              </span>
              <span className="inline-flex items-center gap-2 eyebrow text-ash transition-colors group-hover:text-signal">
                Open case study
                <ArrowRight className="size-3 transition-transform group-hover:translate-x-1" strokeWidth={1.5} aria-hidden="true" />
              </span>
            </span>
            {next.image && (
              <span className="case-next-peek md:col-span-5">
                <span className="relative block aspect-[16/9] w-full overflow-hidden rounded-xl bg-void">
                  <Image src={next.image} alt="" fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover object-top" />
                </span>
              </span>
            )}
          </CurtainLink>
        </section>
      </main>
      <SiteFooter cta />
    </>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <dt className="eyebrow">{label}</dt>
      <dd className="text-[0.9375rem] leading-snug text-chalk">{children}</dd>
    </div>
  );
}

function StoryRow({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <Reveal className="grid gap-4 rule-b py-10 md:grid-cols-12 md:gap-12 md:py-14">
      <h2 className="flex items-baseline gap-3 md:col-span-4">
        <span className="numeric text-label-sm text-signal tracking-eyebrow-wide">{n}</span>
        <span className="font-display text-title font-medium">{title}</span>
      </h2>
      <div className="measure md:col-span-8">{children}</div>
    </Reveal>
  );
}

function ExternalRow({ href, label, live = false }: { href: string; label: string; live?: boolean }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      data-lenis-ignore
      className="group inline-flex items-center gap-2 transition-colors hover:text-signal"
    >
      {live && <span aria-hidden="true" className="case-live" />}
      {label}
      <ArrowUpRight
        className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
