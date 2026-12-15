// src/app/work/page.tsx
//
// The archive: the Lab's constellation (one star per repository), the five
// case studies with a floating screenshot preview, and every public
// repository, filterable by language. Body in components/archive.
//
// Server component. The repository list is fetched with an hour of ISR and
// falls back to a static list on any failure, so a GitHub rate limit cannot
// fail the build or blank the page.

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getRepos } from "@/lib/archive";
import { SITE } from "@/lib/site";
import { works } from "@/lib/works";
import NavBar from "@/components/ui/NavBar";
import SiteFooter from "@/components/layout/SiteFooter";
import ArchiveView from "@/components/archive/ArchiveView";

export const metadata: Metadata = {
  // The root layout's template appends " | Tanish Jain", so writing the suffix
  // here as well would double it.
  title: "All work",
  description:
    "Everything Tanish Jain has built: five case studies and every public repository, from client websites to AI experiments.",
  alternates: { canonical: "/work" },
  openGraph: {
    title: `All work | ${SITE.name}`,
    description: "Five case studies and every public repository, from client websites to AI experiments.",
    url: "/work",
  },
};

export default async function ArchivePage() {
  const { repos, live } = await getRepos();

  return (
    <>
      <NavBar base="/" current="work" />
      <main className="pt-[var(--nav-h)]">
        <div className="gutter pt-8 md:pt-10">
          <Link
            href="/#work"
            className="group inline-flex items-center gap-2 eyebrow text-chalk transition-colors hover:text-signal"
          >
            <ArrowLeft className="size-3 transition-transform group-hover:-translate-x-0.5" strokeWidth={1.5} aria-hidden="true" />
            Back to selected work
          </Link>
        </div>
        <ArchiveView repos={repos} works={works} live={live} />
      </main>
      <SiteFooter cta />
    </>
  );
}
