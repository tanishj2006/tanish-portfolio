// src/app/page.tsx
//
// Server component. Hero, Works and Outro declare their own "use client";
// Stack is fully static apart from its status widget. The page shell itself
// ships no JavaScript.

import NavBar from "@/components/ui/NavBar";
import Hero from "@/components/sections/Hero";
import HowIWork from "@/components/sections/HowIWork";
import Works from "@/components/sections/Works";
import Lab from "@/components/sections/Lab";
import Currently from "@/components/sections/Currently";
import About from "@/components/sections/About";
import Contact from "@/components/sections/Contact";
import { getRepos } from "@/lib/archive";

export default async function Home() {
  // Same source as /work, so both pages show the same repository count.
  // Never throws: falls back to the static list offline or when rate limited.
  const { repos } = await getRepos();
  const archive = repos.map((r) => r.name);

  return (
    <>
      <NavBar />
      <main>
        <Hero />      {/* Act I   — The Entry     */}
        <HowIWork />  {/* S2      — How I work    */}
        <Works archiveCount={archive.length} />     {/* Act III — Selected Works */}
        <Lab archive={archive} />       {/* S4      — The Lab       */}
        <About />     {/* S5      — About         */}
        <Currently /> {/* interstitial: ticker + what is being built now */}
        <Contact />   {/* S7      — Contact + footer */}
      </main>
    </>
  );
}
