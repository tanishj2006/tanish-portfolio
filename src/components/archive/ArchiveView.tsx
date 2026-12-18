"use client";
// src/components/archive/ArchiveView.tsx — the /work page body
//
//   constellation   one star per repository (shared with the Lab)
//   featured        the five case studies; hovering a row floats its
//                   screenshot beside the cursor (fine pointers only; phones
//                   get a thumbnail in the row), click opens with the curtain
//   ledger          every public repository, filterable by language; hovering
//                   a row lights its star above

import Image from "next/image";
import { useMemo, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import type { Repo } from "@/lib/archive";
import type { Work } from "@/lib/works";
import CurtainLink from "@/components/case/CurtainLink";
import Constellation from "@/components/archive/Constellation";

export default function ArchiveView({ repos, works, live }: { repos: Repo[]; works: Work[]; live: boolean }) {
  const [lit, setLit] = useState(-1);
  const [lang, setLang] = useState("All");
  const [peek, setPeek] = useState<string | null>(null);
  const peekEl = useRef<HTMLDivElement>(null);

  const names = useMemo(() => repos.map((r) => r.name), [repos]);
  const urls = useMemo(() => repos.map((r) => r.url), [repos]);

  // Languages by how often they appear, so the chips read most-used first.
  const langs = useMemo(() => {
    const n = new Map<string, number>();
    repos.forEach((r) => r.language && n.set(r.language, (n.get(r.language) ?? 0) + 1));
    return ["All", ...[...n.entries()].sort((a, b) => b[1] - a[1]).map(([l]) => l)];
  }, [repos]);
  const shown = repos
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => lang === "All" || r.language === lang);

  const total = String(repos.length).padStart(2, "0");

  // The floating preview follows the cursor directly (no React state per move).
  const movePeek = (e: React.PointerEvent) => {
    const el = peekEl.current;
    if (!el) return;
    el.style.transform = `translate3d(${e.clientX + 28}px, ${e.clientY - 90}px, 0)`;
  };

  return (
    <>
      {/* ── Header ───────────────────────────────────────────────────── */}
      <section className="gutter pt-8 md:pt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 rule-b pb-3">
          <span className="eyebrow">
            Archive <span className="text-chalk">/ Everything else</span>
          </span>
          <span className="numeric text-label-sm text-signal tracking-eyebrow-wide">{total} REPOSITORIES</span>
        </div>
        <div className="grid gap-6 pt-10 pb-14 md:pt-14 md:pb-20 lg:grid-cols-12 lg:items-end lg:gap-12">
          <h1 className="font-display text-headline font-semibold tracking-editorial lg:col-span-7 md:text-[clamp(3rem,6vw,5.5rem)] md:leading-[0.95]">
            Everything I&apos;ve built<span className="text-signal">.</span>
          </h1>
          <p className="measure text-lead text-slate lg:col-span-5">
            Five case studies, then all {repos.length} public repositories: client work, side projects and
            experiments, each one a star in the sky below.
          </p>
        </div>
      </section>

      {/* ── Featured ─────────────────────────────────────────────────── */}
      <nav aria-label="Case studies" className="gutter pb-16 md:pb-24">
        <div className="flex items-baseline justify-between rule-b pb-3">
          <span className="eyebrow">
            Featured <span className="text-chalk">/ Case studies</span>
          </span>
          <span className="numeric text-label-sm text-ash tracking-eyebrow-wide">
            {String(works.length).padStart(2, "0")}
          </span>
        </div>
        <ul onPointerMove={movePeek} onPointerLeave={() => setPeek(null)}>
          {works.map((w, i) => (
            <li key={w.id}>
              <CurtainLink
                href={`/work/${w.id}`}
                src={w.image}
                aria-label={`Case study: ${w.title}`}
                onMouseEnter={() => setPeek(w.image ?? null)}
                onMouseLeave={() => setPeek(null)}
                className="archive-row group grid grid-cols-[auto_1fr_auto] items-center gap-x-5 gap-y-1 rule-b py-5 md:grid-cols-12 md:py-6"
              >
                {w.image && (
                  <span className="relative block aspect-[16/10] w-20 overflow-hidden rounded-md bg-ink md:hidden">
                    <Image src={w.image} alt="" fill sizes="80px" className="object-cover object-top" />
                  </span>
                )}
                <span className="hidden items-center gap-3 md:col-span-2 md:flex">
                  <span aria-hidden="true" className="archive-dot" />
                  <span className="numeric text-label text-ash tracking-eyebrow">
                    {String(i + 1).padStart(2, "0")} {"//"} {w.year}
                  </span>
                </span>
                <span className="font-display text-title tracking-editorial transition-colors group-hover:text-signal md:col-span-5">
                  {w.title}
                </span>
                <span className="hidden numeric text-label text-slate tracking-eyebrow uppercase md:col-span-4 md:block">
                  {w.category}
                </span>
                <span className="inline-flex justify-end md:col-span-1">
                  <ArrowRight
                    className="size-4 text-ash transition-transform group-hover:translate-x-1 group-hover:text-signal"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </span>
              </CurtainLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Floating preview (fine pointers only, see CSS) */}
      <div ref={peekEl} aria-hidden="true" className="archive-peek" data-on={peek ? "" : undefined}>
        {works.map(
          (w) =>
            w.image && (
              <Image
                key={w.id}
                src={w.image}
                alt=""
                width={1400}
                height={788}
                sizes="22rem"
                className="archive-peek-img"
                data-on={peek === w.image ? "" : undefined}
              />
            ),
        )}
      </div>

      {/* ── Ledger ───────────────────────────────────────────────────── */}
      <section aria-label="All repositories" className="gutter pb-20 md:pb-28">
        <div className="flex flex-col gap-4 rule-b pb-4 md:flex-row md:items-baseline md:justify-between">
          <span className="eyebrow">
            Repositories <span className="text-chalk">/ Newest first</span>
          </span>
          <div role="radiogroup" aria-label="Filter by language" className="flex flex-wrap gap-2">
            {langs.map((l) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={lang === l}
                onClick={() => setLang(l)}
                className="chip"
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-8 pt-6 lg:grid-cols-12 lg:gap-12">
          {/* The sky stays in view while the list scrolls: hovering a row
              lights its star, hovering a star names it. */}
          <aside className="lg:col-span-5">
            <div className="archive-sky">
              <Constellation names={names} urls={urls} lit={lit} />
              <p className="numeric text-label-sm text-ash tracking-eyebrow-wide uppercase">
                {total} stars · <span className="on-mouse">hover one to name it</span>
                <span className="on-touch">tap one to name it, again to open</span>
              </p>
            </div>
          </aside>
          <ul className="lg:col-span-7">
            {shown.map(({ r, i }) => (
              <li key={r.name}>
                <a
                  href={r.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  data-lenis-ignore
                  aria-label={`${r.name} on GitHub (opens in a new tab)`}
                  onMouseEnter={() => setLit(i)}
                  onMouseLeave={() => setLit(-1)}
                  onFocus={() => setLit(i)}
                  onBlur={() => setLit(-1)}
                  className="archive-row group grid grid-cols-[auto_1fr_auto] items-baseline gap-x-4 gap-y-1 rule-b py-4"
                >
                  <span aria-hidden="true" className="archive-dot translate-y-[-1px]" />
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="font-display text-[1.25rem] leading-tight tracking-editorial transition-colors group-hover:text-signal">
                      {r.name}
                    </span>
                    {r.description && <span className="text-caption text-slate">{r.description}</span>}
                  </span>
                  <span className="flex flex-col items-end gap-1 text-right">
                    <span className="numeric text-label-sm text-chalk tracking-eyebrow uppercase">
                      {r.language ?? "--"}
                    </span>
                    <span className="numeric text-label-sm text-ash tracking-eyebrow">{r.updated}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        {!live && (
          <p className="pt-6 eyebrow text-ash">Saved list · GitHub was unreachable when this page was built</p>
        )}
      </section>
    </>
  );
}
