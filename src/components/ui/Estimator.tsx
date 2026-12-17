"use client";
// src/components/ui/Estimator.tsx — "How long would your idea take?"
//
// 1. The visitor picks a project type and any add-ons.
// 2. The timeline comes from Tanish's own table (src/lib/estimate.ts), shown
//    as a row of dots, one per week (or per day for short jobs).
// 3. "Ask for a quote" fills the inquiry form with the picks and the
//    estimate (window event "tj:quote", read by InquiryForm).
//
// Time only, never price. (An AI "read my idea" step was removed: the free
// Gemini tier was too unreliable for a portfolio.)

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { ADDONS, BASES, estimate, type AddonId, type BaseId } from "@/lib/estimate";

export type QuoteDetail = { type: string; message: string };

export default function Estimator() {
  const [base, setBase] = useState<BaseId | null>(null);
  const [addons, setAddons] = useState<AddonId[]>([]);
  const [other, setOther] = useState(false);

  const est = estimate(base, addons, other);

  // The result panel has a fixed height so both columns stay aligned; a long
  // breakdown scrolls inside it. A bottom fade shows only while there is more
  // below.
  const linesRef = useRef<HTMLUListElement>(null);
  const fade = (el: HTMLElement) => {
    const more = el.scrollHeight - el.scrollTop - el.clientHeight > 2;
    if (more) el.dataset.more = "";
    else delete el.dataset.more;
  };
  useEffect(() => {
    if (linesRef.current) fade(linesRef.current);
  });

  const toggle = (id: AddonId) =>
    setAddons((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));

  function quote() {
    const b = BASES.find((x) => x.id === base);
    const picked = ADDONS.filter((a) => addons.includes(a.id)).map((a) => a.label);
    const lines = [
      b ? `Project: ${b.label}` : "",
      picked.length ? `Add-ons: ${picked.join(", ")}` : "",
      other ? "Also needs something custom." : "",
      est?.label ? `Rough estimate: ${est.label}` : "",
      "",
      "About the idea: ",
    ].filter((l, i, all) => l || i === all.length - 2);
    const detail: QuoteDetail = { type: b?.formType ?? "Something else", message: lines.join("\n") };
    // InquiryForm fills itself in; Contact scrolls to it.
    window.dispatchEvent(new CustomEvent<QuoteDetail>("tj:quote", { detail }));
  }

  // Dots: one per week (one per day under a week). Solid up to the short
  // end of the range, dim up to the long end.
  const unit = est && est.max > 6 ? 7 : 1;
  const solid = est ? Math.max(1, Math.ceil(est.min / unit)) : 0;
  const total = est ? Math.max(solid, Math.ceil(est.max / unit)) : 0;

  return (
    <div className="estimator">
      <div className="flex flex-col gap-2">
        <span className="eyebrow text-signal">HOW LONG WOULD YOUR IDEA TAKE?</span>
        <p className="text-body text-slate">Pick what you need, get a rough timeline, then ask for a quote.</p>
      </div>

      <fieldset className="flex flex-col gap-2.5">
        <legend className="eyebrow pb-2.5">PROJECT TYPE</legend>
        <div className="flex flex-wrap gap-2">
          {BASES.map((b) => (
            <button
              key={b.id}
              type="button"
              role="radio"
              aria-checked={base === b.id}
              onClick={() => setBase(b.id)}
              className="chip"
            >
              {b.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2.5">
        <legend className="eyebrow pb-2.5">ADD-ONS</legend>
        <div className="flex flex-wrap gap-2">
          {ADDONS.map((a) => (
            <button
              key={a.id}
              type="button"
              role="checkbox"
              aria-checked={addons.includes(a.id)}
              onClick={() => toggle(a.id)}
              className="chip"
            >
              {a.label}
            </button>
          ))}
          <button type="button" role="checkbox" aria-checked={other} onClick={() => setOther((o) => !o)} className="chip">
            Other
          </button>
        </div>
      </fieldset>

      {/* Result */}
      <div className="estimator-result" aria-live="polite">
        <div className="estimator-body">
        {!est ? (
          <p className="text-body text-ash">Pick a project type to see a timeline.</p>
        ) : est.label ? (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <span className="font-display text-title font-semibold">
                {est.label.charAt(0).toUpperCase() + est.label.slice(1)}
              </span>
              <span className="numeric text-label-sm text-ash tracking-eyebrow">
                {unit === 7 ? "1 DOT = 1 WEEK" : "1 DOT = 1 DAY"}
              </span>
            </div>
            <div className="estimator-dots" aria-hidden="true">
              {Array.from({ length: total }, (_, i) => (
                <span key={i} data-solid={i < solid || undefined} />
              ))}
            </div>
            <ul
              ref={linesRef}
              onScroll={(e) => fade(e.currentTarget)}
              data-lenis-prevent
              className="estimator-lines"
            >
              {est.lines.map((l) => (
                <li key={l.label} className="flex justify-between gap-4 text-caption text-slate">
                  <span>{l.label}</span>
                  <span className="numeric text-ash">{l.range}</span>
                </li>
              ))}
              {est.custom && (
                <li className="text-caption text-signal">+ Something custom: I&apos;ll estimate that on a call.</li>
              )}
            </ul>
          </>
        ) : (
          <p className="text-body text-chalk">
            That one needs a proper look. Send it over and I&apos;ll give you a timeline after a quick call.
          </p>
        )}
        </div>
        <p className="text-caption text-ash">Rough estimate. The final timeline comes after a quick call.</p>
        <button
          type="button"
          onClick={quote}
          disabled={!base}
          className="group inline-flex h-11 items-center gap-2 self-start rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-signal-contrast transition-transform hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-40"
        >
          Ask for a quote
          <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
