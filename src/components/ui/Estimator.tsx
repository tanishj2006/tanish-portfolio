"use client";
// src/components/ui/Estimator.tsx — "How long would your idea take?"
//
// 1. The visitor describes the idea; /api/estimate (Gemini) ticks the
//    matching project type and add-ons. They can change any of them.
// 2. The timeline comes from Tanish's own table (src/lib/estimate.ts), shown
//    as a row of dots, one per week (or per day for short jobs).
// 3. "Ask for a quote" fills the inquiry form with the idea, the picks and
//    the estimate (window event "tj:quote", read by InquiryForm).
//
// Without the API key (503), on the rate limit (429) or on any error, the
// checklist still works by hand. Time only, never price.

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { ADDONS, BASES, estimate, type AddonId, type BaseId } from "@/lib/estimate";

type Ai = "idle" | "reading" | "done" | "manual" | "limited" | "error";

export type QuoteDetail = { type: string; message: string };

export default function Estimator() {
  const [idea, setIdea] = useState("");
  const [base, setBase] = useState<BaseId | null>(null);
  const [addons, setAddons] = useState<AddonId[]>([]);
  const [other, setOther] = useState(false);
  const [ai, setAi] = useState<Ai>("idle");
  const [summary, setSummary] = useState("");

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

  async function read() {
    if (idea.trim().length < 8) return;
    setAi("reading");
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea }),
      });
      if (res.status === 503) return setAi("manual");
      if (res.status === 429) return setAi("limited");
      if (!res.ok) return setAi("error");
      const out = (await res.json()) as { base: BaseId; addons: AddonId[]; other: boolean; summary: string };
      setBase(out.base);
      setAddons(out.addons);
      setOther(out.other);
      setSummary(out.summary);
      setAi("done");
    } catch {
      setAi("error");
    }
  }

  const toggle = (id: AddonId) =>
    setAddons((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));

  function quote() {
    const b = BASES.find((x) => x.id === base);
    const picked = ADDONS.filter((a) => addons.includes(a.id)).map((a) => a.label);
    const lines = [
      idea.trim(),
      "",
      b ? `Project: ${b.label}` : "",
      picked.length ? `Add-ons: ${picked.join(", ")}` : "",
      other ? "Also needs something custom." : "",
      est?.label ? `Rough estimate: ${est.label}` : "",
    ].filter((l, i) => l || i === 1);
    const detail: QuoteDetail = { type: b?.formType ?? "Something else", message: lines.join("\n").trim() };
    // InquiryForm fills itself in; Contact scrolls to it.
    window.dispatchEvent(new CustomEvent<QuoteDetail>("tj:quote", { detail }));
  }

  // Dots: one per week (one per day under a week). Solid up to the short
  // end of the range, dim up to the long end.
  const unit = est && est.max > 6 ? 7 : 1;
  const solid = est ? Math.max(1, Math.ceil(est.min / unit)) : 0;
  const total = est ? Math.max(solid, Math.ceil(est.max / unit)) : 0;

  const note: Record<Ai, string> = {
    idle: "",
    reading: "Reading your idea…",
    done: summary ? `Got it: ${summary}` : "Ticked what your idea needs. Change anything below.",
    manual: "Tick what you need below.",
    limited: "That's a lot of ideas. Tick what you need below.",
    error: "Couldn't read that one. Tick what you need below.",
  };

  return (
    <div className="estimator">
      <div className="flex flex-col gap-2">
        <span className="eyebrow text-signal">HOW LONG WOULD YOUR IDEA TAKE?</span>
        <p className="text-body text-slate">Describe it, get a rough timeline, then ask for a quote.</p>
      </div>

      <div className="flex flex-col gap-3">
        <label htmlFor="est-idea" className="sr-only">
          Your idea
        </label>
        <textarea
          id="est-idea"
          rows={3}
          maxLength={600}
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          placeholder="e.g. An online store for my saree shop with WhatsApp orders, in Hindi and English"
          className="estimator-input"
        />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            onClick={read}
            disabled={ai === "reading" || idea.trim().length < 8}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-rule-strong px-4 text-[0.875rem] text-chalk transition-colors hover:border-signal disabled:opacity-40"
          >
            <Sparkles className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
            {ai === "reading" ? "Reading…" : "Read my idea"}
          </button>
          <span role="status" aria-live="polite" className="text-caption text-ash">
            {note[ai]}
          </span>
        </div>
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
          <p className="text-body text-ash">Pick a project type or describe your idea to see a timeline.</p>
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
