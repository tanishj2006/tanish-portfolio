// src/lib/caseStudies.ts
//
// The long form for each /work/<slug> page: a facts strip, the story in three
// plain parts, and extra screens. Kept apart from works.ts, which holds what
// the home deck and the metadata need.
//
// Rules for this copy: plain words a shop owner would use, no invented
// numbers (only figures visible on the live sites), and no place framing.
// "changed" states what is true today; add measured results when there are
// some.

export type CaseStudy = {
  kind: string;
  role: string;
  story: {
    problem: string;
    built: string[];
    changed: string;
  };
  /** 1400x788 captures in /public/work. */
  gallery: { src: string; alt: string }[];
};

export const caseStudies: Record<string, CaseStudy> = {
  jaylaxmi: {
    kind: "Client · Catalogue website",
    role: "Design, build and launch · Solo",
    story: {
      problem:
        "A lighting showroom with thousands of chandeliers, pendants and wall lights, but the range only existed in brochures and phone photos. Customers could not browse before visiting, and a normal online shop did not fit: prices are agreed with each customer, not printed.",
      built: [
        "A catalogue of 7,360 fixtures, filterable by category and brand and searchable by model code, name or wattage.",
        "A page for every product with its specifications and one clear action: Inquire on WhatsApp, with the model already in the message.",
        "An image pipeline that turns each brand's photo dump into fast, consistent WebP images named by the real model code.",
        "Search groundwork from day one: every product is its own indexable page with structured data.",
      ],
      changed:
        "Customers can now see the full range before they visit and ask for an exact model. The owner and I keep the catalogue up to date together, and it is the site I show other businesses first.",
    },
    gallery: [
      {
        src: "/work/jaylaxmi-featured.webp",
        alt: "Jay Laxmi Light House home page: the Featured This Season grid of chandeliers, hanging lights and wall lights, each labelled with its brand and model code.",
      },
      {
        src: "/work/jaylaxmi-catalogue.webp",
        alt: "The Catalogue page: 7,360 fixtures, a search box for SKU, name or wattage, category and brand filters with counts, and a grid of product photos.",
      },
      {
        src: "/work/jaylaxmi-product.webp",
        alt: "A product page for the ArtELux ALP-4341 chandelier: photo on the left; dimensions, an Inquire on WhatsApp button and a specifications table on the right.",
      },
    ],
  },

  ambika: {
    kind: "Client · Online store",
    role: "Design, build and launch · Solo",
    story: {
      problem:
        "A specialist cycling store moving off its old website. It needed a real shop: products from many brands, sizes and variants, sale prices and checkout, run by the shop's own team rather than a developer.",
      built: [
        "A custom-styled storefront on Zoho Commerce, laid out like the best cycling retailers: clear departments, brand tags and sale pricing.",
        "A catalogue organised into departments (apparel, tools and maintenance, accessories, nutrition, spares, trainers), with written category pages for search.",
        "Variants grouped under one product instead of duplicate listings, so a size or model is a choice, not a separate page.",
        "Accounts, wishlist, cart and checkout, plus a chat widget for questions before buying.",
      ],
      changed:
        "The shop sells online and updates products, prices and stock from Zoho's dashboard without waiting on a developer. It is the store I show other retailers.",
    },
    gallery: [
      {
        src: "/work/ambika-computers.webp",
        alt: "Ambika Cycle Stores home page: a Computers row of Magene and Wahoo GPS bike computers with prices, above a Trainers row.",
      },
      {
        src: "/work/ambika-category.webp",
        alt: "The Trainers category page: a written introduction, filter controls, sort by Most Popular, and smart trainers from Wahoo, Magene and JetBlack.",
      },
      {
        src: "/work/ambika-product.webp",
        alt: "A product page for the Wahoo ELEMNT BOLT 2.0 GPS bike computer: image gallery, brand tags, sale price and a display size option.",
      },
    ],
  },

  "nine-percent-club": {
    kind: "Own product · Learning site",
    role: "Idea, writing, design and build · Solo",
    story: {
      problem:
        "Most people who start trading lose money: by SEBI's count, 91 of every 100 individual F&O traders did in FY25. Beginners learn from tips and reels that skip the one thing that decides it, the cost of every trade. And most of what exists is in English only.",
      built: [
        "A nine-chapter course, about four minutes each, that starts from zero: what a share is, who sets the price, how to read a chart.",
        "A ₹2,000 counter in the header that follows the reader's money through every chapter, so the lesson is felt, not just read.",
        "A cost breakdown that itemises every charge on one trade, from brokerage to the SEBI fee, using a cost engine ported from my own backtester and tested against reference data.",
        "English and Hindi as equals, with light and dark modes and scroll-driven pages.",
      ],
      changed:
        "A beginner can see, in rupees, why a ₹1,000 trade with no price movement still ends down 3.76%, in the language they read best, for free.",
    },
    gallery: [
      {
        src: "/work/nine-costs.webp",
        alt: "Chapter 04, What a trade really costs: bars for brokerage, DP charge, STT, GST, stamp duty, exchange charge and SEBI fee adding up to ₹37.62, above the line: The share did not move. You are down 3.76%.",
      },
      {
        src: "/work/nine-chapters.webp",
        alt: "The 9% Club home page: a picker of all nine chapters, from The cold coffee cart to What actually works, above Chapter 00: You have ₹2,000. Let's buy a business.",
      },
      {
        src: "/work/nine-hindi.webp",
        alt: "The 9% Club in Hindi: the title, a Hindi subtitle, a start button for chapter 00, and a grid of 100 people where 91 are filled in.",
      },
    ],
  },

  jurisbridge: {
    kind: "Own project · AI tool",
    role: "Idea, design and build · Solo",
    story: {
      problem:
        "People sign rental agreements and contracts they do not fully understand. Pasting one into an AI chat helps, but it also hands names, phone numbers and ID numbers to a third party.",
      built: [
        "A Tenant / Renter persona, so the contract is read from the renter's side of the table, not the landlord's.",
        "A privacy guardrail that finds and removes emails, phone numbers, ID and card numbers in the browser, before anything is sent.",
        "Structured requests to Google Gemini, so the answer comes back in a consistent, readable shape instead of free-form chat.",
      ],
      changed:
        "A contract can be understood without trusting anyone with the personal details in it, and the privacy step is visible on screen, so users can see it working.",
    },
    gallery: [],
  },

  "urban-incident": {
    kind: "Own project · AI system",
    role: "Idea, design and build · Solo",
    story: {
      problem:
        "City complaints arrive as photos, messages, voice notes and pins on a map. The same pothole gets reported again and again, reports land with the wrong department, and nothing checks that a job marked done was actually done.",
      built: [
        "One intake for every format: Google Gemini reads the photo, text and voice note, and the GPS point places it on the map.",
        "Duplicates merged by place and time, then each incident prioritised and routed to the department that owns it.",
        "Human-in-the-loop rules enforced in code: no closure without an after photo, a priority override is stored beside the AI's suggestion instead of replacing it, and low-confidence calls go to a person.",
        "A trace for every report showing what each step decided and how long it took.",
      ],
      changed:
        "Every decision, by the AI or by a person, can be checked afterwards, and a complaint cannot quietly disappear.",
    },
    gallery: [],
  },
};

export function getCaseStudy(id: string): CaseStudy | undefined {
  return caseStudies[id];
}
