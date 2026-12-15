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

/** S4 · The Lab. Experiments, hackathons and research, nested in a zoom. */
export const lab = {
  index: "04",
  title: "The Lab",
  kicker: "EXPERIMENTS & HACKATHONS",
  experiments: [
    {
      name: "OceanFIR",
      line: "Matches Sentinel-1 radar oil-slick detections with ships' AIS blackouts to point to the vessel most likely responsible.",
      tag: "SIH · Satellite radar · Geospatial",
      href: "https://github.com/tanishj2006/OceanFIR",
      image: "/lab/oceanfir.webp",
      imageAlt:
        "OceanFIR workspace: a Sentinel-1 radar image of the Mississippi Delta with an oil slick outlined in red, vessel tracks with AIS gaps marked, and an at-a-glance panel naming the suspected vessel with an 80.1% match.",
      imagePosition: "18% 40%",
    },
    {
      name: "Aura Assistant",
      line: "A multilingual fan assistant for FIFA World Cup 2026 stadiums, with a 3D venue, crowd levels and accessible routes.",
      tag: "Hackathon · AI chat · Three.js",
      href: "https://github.com/tanishj2006/aura-2026-stadium-ops",
      image: "/lab/aura.webp",
      imageAlt:
        "Aura Assistant: a chat panel with suggested questions about gates, crowds, accessible routes and energy, beside a 3D model of the stadium with Gate A marked.",
      imagePosition: "72% 45%",
    },
    {
      name: "StreamVerse",
      line: "A Gujarati entertainment chatbot built on 150 hand-annotated queries across six intents.",
      tag: "NLP · Gujarati",
      href: "https://github.com/tanishj2006/StreamVerse",
      motif: "words",
    },
    {
      name: "Visual Product Search",
      line: "A Google Lens-style Android app: point your phone at a product and find it, on-device with ML Kit.",
      tag: "Android · ML Kit · On-device",
      href: "https://github.com/tanishj2006/Visual-Product-Search-with-ML-Kit",
      motif: "scan",
    },
  ] as {
    name: string;
    line: string;
    tag: string;
    href: string;
    image?: string;
    imageAlt?: string;
    imagePosition?: string;
    motif?: "words" | "scan";
  }[],
  archive: {
    title: "Everything else",
    line: "repositories on GitHub: coursework, clones, models and half-finished ideas.",
    href: "https://github.com/tanishj2006?tab=repositories",
    repos: [
      "tflite-object-detection-model",
      "Cashless-village",
      "Fitness-Tracker",
      "Expense-Tracker",
      "forkify",
      "mapty",
      "Bankist",
      "Node-Farm",
      "web-resume",
      "Omnifood",
      "Concert-Landing-Page",
      "Guess-My-Number",
    ],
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

export const stack = {
  act: "ACT IV",
  actTitle: "The Stack",
  index: "004",
  eyebrow: "02 // THE STACK",
  statement: "The tools I actually work with, and what each one does.",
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
  eyebrow: "CURRENTLY",

  // The eyebrow above already reads CURRENTLY, so the line itself does not
  // repeat the prefix or the band renders "CURRENTLY CURRENTLY: ...".
  line: "Architecting client platforms, experimenting with AI workflows & low-latency runtimes, and building in the open.",

  // Shown as a mono stamp beside the line. Update it when the line changes.
  since: "Q4 2026",
} as const;

/** Marquee ticker. Rendered twice to form a seamless loop. */
export const ticker: string[] = [
  "AVAILABLE FOR COLLABORATION",
  "FULL-STACK ENGINEERING",
  "SYSTEMS",
  "INTERFACE",
  "RENDER LOOP",
  "MUMBAI, IN",
];

export const inquiry = {
  eyebrow: "INQUIRY",
  heading: "Send me a message",
  types: [
    "FREELANCE",
    "FULL-TIME",
    "COLLABORATION",
    "SOMETHING ELSE",
  ] as const,
  success: "TRANSMISSION RECEIVED // WILL REPLY SHORTLY",
  mailtoNote: "Opening your mail client. No form endpoint is configured yet.",
} as const;
