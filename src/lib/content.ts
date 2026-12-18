// src/lib/content.ts
//
// Editorial copy, kept out of the components so wording can be revised without
// touching animation or layout code.
//
// A word wrapped in *asterisks* renders in --color-signal. Keep it to one or
// two per act: the accent budget is roughly 5% of the viewport.

export const BUILD_VERSION = "V2.0.0";

export const hero = {
  /** Visually hidden half of the <h1>; the visible half is the giant name. */
  role: "full-stack developer",
  eyebrow: "Based in Mumbai · Working worldwide",

  // The tagline swaps with the theme (CSS, not JS): "after dark" by Night,
  // "in daylight" by Day. "Shipped" carries the accent.
  taglineNight: "Built after dark.",
  taglineDay: "Built in daylight.",
  taglineAccent: "Shipped",
  taglineEnd: "properly.",

  // Deliberately written to be lifted whole. It is the one sentence on the
  // site that states the entity, the role and the place in plain third
  // person, which is the form a search snippet or an answer engine can quote
  // without having to assemble it from fragments. Every item in it is
  // checkable against works.ts; do not add any that is not.
  lede: "Tanish Jain is a full-stack developer in Mumbai building Next.js and TypeScript web apps: a lighting catalogue platform, a Zoho Commerce storefront, a bilingual course on the Indian stock market, and AI tools built on Gemini.",

  ctaPrimary: { label: "See the work", href: "#work" },
  ctaSecondary: { label: "Say hi", href: "#contact" },
  status: "Available for work",
} as const;

/** Technical spec card, right column of Act I. */
export const spec = {
  label: "SPEC // 01",
  rows: [
    ["DISCIPLINE", "FULL-STACK & GRAPHICS"],
    ["STACK", "NEXT.JS / TYPESCRIPT / POSTGRES"],
    ["RUNTIMES", "EDGE & NODE"],
    ["LOCATION", "MUMBAI, IN"],
  ] as const satisfies readonly (readonly [string, string])[],
} as const;

/** S2 · How I work. Client-facing: what it is like to hire Tanish. */
export const howIWork = {
  index: "02",
  title: "How I work",
  kicker: "FROM FIRST CALL TO AFTERCARE",
  // One *accent* word. The thread dot lands just before the first word.
  statement:
    "I don't hand over a template. I build the thing your business actually needs, then *stay* to make it grow.",
  steps: [
    { n: "01", title: "Listen", line: "Calls, goals, what you sell.", tag: "Discovery" },
    { n: "02", title: "Design", line: "Layout and look, approved before any code.", tag: "Your sign-off first" },
    {
      n: "03",
      title: "Build",
      line: "Websites, online stores, dashboards and custom tools. The right stack for the job.",
      tag: "Next.js · React · Node · Python · WooCommerce · Zoho Commerce",
    },
    { n: "04", title: "Ship and stay", line: "Launch, then Search Console, fixes and updates.", tag: "Aftercare" },
  ],
} as const;

/** S4 · The Lab. Experiments as dot specimens under a microscope. */
export const lab = {
  index: "04",
  title: "The Lab",
  kicker: "EXPERIMENTS & HACKATHONS",
  experiments: [
    {
      code: "EXP-01 · SIH",
      name: "OceanFIR",
      line: "Matches Sentinel-1 radar oil-slick detections with ships' AIS blackouts to point to the vessel most likely responsible.",
      tag: "Satellite radar · Geospatial",
      href: "https://github.com/tanishj2006/OceanFIR",
      scene: "radar",
    },
    {
      code: "EXP-02 · Hackathon",
      name: "Aura Assistant",
      line: "A multilingual fan assistant for FIFA World Cup 2026 stadiums, with a 3D venue, crowd levels and accessible routes.",
      tag: "AI chat · Three.js",
      href: "https://github.com/tanishj2006/aura-2026-stadium-ops",
      scene: "stadium",
    },
    {
      code: "EXP-03 · NLP",
      name: "StreamVerse",
      line: "A Gujarati entertainment chatbot built on 150 hand-annotated queries across six intents.",
      tag: "NLP · Gujarati",
      href: "https://github.com/tanishj2006/StreamVerse",
      scene: "intents",
    },
    {
      code: "EXP-04 · Android",
      name: "Visual Product Search",
      line: "A Google Lens-style Android app: point your phone at a product and find it, on-device with ML Kit.",
      tag: "ML Kit · On-device",
      href: "https://github.com/tanishj2006/Visual-Product-Search-with-ML-Kit",
      scene: "viewfinder",
    },
  ] as {
    code: string;
    name: string;
    line: string;
    tag: string;
    href: string;
    scene: "radar" | "stadium" | "intents" | "viewfinder";
  }[],
  archive: {
    code: "EXP-05 · Archive",
    title: "Everything else",
    line: "repositories on GitHub.",
    // The stars answer to hover with a mouse, to taps on a touch screen.
    hint: "Hover a star to name it.",
    touchHint: "Tap a star to name it, again to open.",
    href: "https://github.com/tanishj2006?tab=repositories",
  },
};

export type Token = { text: string; emphasis: boolean };

/** Splits a line into word tokens, flagging the *emphasised* ones. */
export function tokenize(line: string): Token[] {
  return line
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => ({
      text: word.replace(/\*/g, ""),
      emphasis: word.includes("*"),
    }));
}

/** S5 · About. Plain words on the left, the ID card on the right. */
export const about = {
  index: "05",
  title: "About",
  kicker: "WHO'S BEHIND THE DOTS",
  heading: "The person behind the dots",
  headingAccent: ".",
  body: "I'm Tanish, a Computer Engineering student in Mumbai. I build websites, online stores and web apps for businesses as a freelancer, and I spend the rest of my time on AI and NLP experiments.",
  facts: ["Based in Mumbai · Working worldwide", "B.Tech Computer Engineering", "Available for work"],
  card: {
    id: "TJ-2026",
    role: "Full-stack developer",
    base: "Mumbai, IN",
    reach: "Worldwide",
    status: "Available",
  },
  photo: "/me/id.webp",
} as const;

/** S7 · Contact. */
export const contact = {
  index: "06",
  title: "Contact",
  kicker: "EMAIL · WHATSAPP · FORM",
  headline: ["Got something to build?", "Let's talk."],
  availability: "Available for work · usually replies within a day",
  whatsapp: "+91 9145245038",
  whatsappText: "Hi Tanish, I found you on tanishj.dev and have a project in mind.",
} as const;

export const outro = {
  act: "ACT V",
  actTitle: "Contact",
  index: "005",

  // --text-mega finally earns its place. Authored breaks, same reasoning as
  // the hero: the designer picks where a monumental line breaks.
  headline: ["LET'S", "TALK."],

  lede: "I'm open to internships, freelance work and collaborations. Email is the fastest way to reach me.",

  // Set NEXT_PUBLIC_CONTACT_EMAIL in Vercel to route mail somewhere else
  // (a forwarding alias on a custom domain, say) without a redeploy of this
  // file. The literal is the address you asked to publish.
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "tanishj52@gmail.com",

  place: "DESIGNED & ARCHITECTED IN MUMBAI, IN",
} as const;

export type SocialLink = { n: string; label: string; handle: string; href: string };

export const socials: SocialLink[] = [
  {
    n: "01",
    label: "GITHUB",
    handle: "tanishj2006",
    href: "https://github.com/tanishj2006",
  },
  {
    n: "02",
    label: "LINKEDIN",
    handle: "tanish-jain",
    href: "https://www.linkedin.com/in/tanish-jain-7b37032bb",
  },
  {
    n: "03",
    label: "X",
    handle: "tanishj52",
    href: "https://x.com/tanishj52",
  },
];

export const currently = {
  buildingLabel: "NOW BUILDING",
  building: "A SaaS product for a client, plus websites, online stores and my own side projects.",
  commitLabel: "LAST COMMIT",
  timeLabel: "LOCAL TIME",
  replies: "Usually replies within a day.",
} as const;

/** Marquee ticker. Rendered twice to form a seamless loop. */
export const ticker: string[] = [
  "Available for work",
  "Websites · Stores · Web apps",
  "Based in Mumbai · Working worldwide",
  "Next.js · React · Node · Python",
];

export const inquiry = {
  types: ["Website", "Online store", "Web app", "Something else"] as const,
  success: "Got it. I'll reply within a day.",
  mailtoNote: "Opening your mail app. The form isn't connected yet.",
} as const;
