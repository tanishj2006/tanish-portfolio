// src/components/sections/Currently.tsx — S6: Currently
//
// A scroll-following ticker, then three live cells: what Tanish is building,
// his latest public commit (fetched on the server, cached 10 minutes, hidden
// if GitHub is unreachable) and his local time. Server component; only the
// ticker, the clock and the relative time hydrate.

import { ArrowUpRight } from "lucide-react";
import ScrollTicker from "@/components/ui/ScrollTicker";
import LocalTime from "@/components/ui/LocalTime";
import TimeAgo from "@/components/ui/TimeAgo";
import { currently, ticker } from "@/lib/content";
import { getLatestCommit } from "@/lib/github";

export default async function Currently() {
  const commit = await getLatestCommit();

  return (
    <section id="now" aria-labelledby="now-title" className="relative bg-void">
      <h2 id="now-title" className="sr-only">
        Currently
      </h2>
      <ScrollTicker items={ticker} className="rule-t rule-b py-4" />

      <div className="gutter grid rule-b md:grid-cols-3">
        {/* Now building */}
        <div className="flex flex-col gap-4 py-10 md:py-12 md:pr-10">
          <span className="eyebrow text-signal">{currently.buildingLabel}</span>
          <p className="text-lead text-chalk text-balance">{currently.building}</p>
        </div>

        {/* Last commit */}
        <div className="flex flex-col gap-4 border-t border-rule py-10 md:border-t-0 md:border-l md:px-10 md:py-12">
          <span className="eyebrow text-signal">{currently.commitLabel}</span>
          {commit ? (
            <a
              href={commit.url}
              target="_blank"
              rel="noreferrer noopener"
              data-lenis-ignore
              className="group flex flex-col gap-3"
              aria-label={`Latest commit in ${commit.repo}: ${commit.message} (opens in a new tab)`}
            >
              <span className="line-clamp-2 text-lead text-chalk transition-colors group-hover:text-signal">
                {commit.message}
              </span>
              <span className="numeric inline-flex items-center gap-2 text-label-sm text-ash tracking-eyebrow uppercase">
                {commit.repo} · <TimeAgo iso={commit.date} />
                <ArrowUpRight className="size-3" strokeWidth={1.5} aria-hidden="true" />
              </span>
            </a>
          ) : (
            <a
              href="https://github.com/tanishj2006"
              target="_blank"
              rel="noreferrer noopener"
              data-lenis-ignore
              className="text-lead text-chalk transition-colors hover:text-signal"
            >
              On GitHub ↗
            </a>
          )}
        </div>

        {/* Local time */}
        <div className="flex flex-col gap-4 border-t border-rule py-10 md:border-t-0 md:border-l md:pl-10 md:py-12">
          <span className="eyebrow text-signal">{currently.timeLabel}</span>
          <span className="text-lead text-chalk">
            Mumbai · <LocalTime timeZone="Asia/Kolkata" label="IST" />
          </span>
          <span className="text-body text-slate">{currently.replies}</span>
        </div>
      </div>
    </section>
  );
}
