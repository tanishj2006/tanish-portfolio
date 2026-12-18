# tanish.dev

The portfolio of **Tanish Jain**, full-stack developer. Based in Mumbai, working worldwide.

**[tanishj.dev](https://tanishj.dev)** · [All work](https://tanishj.dev/work) · [LinkedIn](https://www.linkedin.com/in/tanish-jain-7b37032bb) · [Email](mailto:tanishj52@gmail.com)

[![tanish.dev: Built after dark. Shipped properly.](https://tanishj.dev/opengraph-image)](https://tanishj.dev)

Built with Next.js 16, React 19, Tailwind CSS v4, GSAP and Lenis. Night by default, Day on a switch.

## What's on it

| Section | What it does |
| --- | --- |
| **Hero** | My photo redrawn as amber dots on a canvas; they scatter under the cursor. First visits get a short "lights on" intro where the dots burst out of a single point. |
| **How I work** | A pinned statement. An amber "thread" dot leaves here and travels through the page, docking in later sections. |
| **Selected work** | A card deck of five projects. Each opens a case study (`/work/[slug]`) through a curtain transition. |
| **The Lab** | Experiments and hackathons on a pinned, scrolling timeline, each with its own canvas dot scene. |
| **About** | An ID card hanging on a rope. Drag it, swing it, flip it. |
| **Currently** | A ticker and my latest public GitHub commit (refreshed every 10 minutes). |
| **Contact** | A timeline estimator (pick a project type and add-ons, see the weeks as dots) that fills in the inquiry form, plus email and WhatsApp. |

Also:

- **`/work`**: the archive. Every public repo, live from the GitHub API, drawn as a constellation with one star per repo.
- **⌘K / Ctrl K**: a command palette to jump anywhere. A right-click menu has the same shortcuts.
- **Night / Day** themes, switched with a View Transition.
- **Sound**: small UI sounds synthesised with Web Audio (no audio files). Off until you turn it on.
- **Accessibility**: respects reduced motion (no intro, no smooth scroll, no scrubbing), keyboard focus scrolls pinned sections into view, and every colour pair meets 4.5:1.

## Stack

| | |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Components, ISR), React 19, TypeScript |
| Styling | Tailwind CSS v4 (CSS-first tokens in `globals.css`) |
| Motion | GSAP 3 + ScrollTrigger, Lenis smooth scroll on the GSAP ticker |
| Graphics | Canvas 2D for every dot scene, `next/og` for the share image |
| Data | GitHub REST API (repos, latest commit), Web3Forms (contact form) |
| Fonts | Bricolage Grotesque, Inter, JetBrains Mono (`next/font`) |
| Hosting | Vercel, with Vercel Analytics |

## Run it locally

Needs Node.js 20 or newer.

```bash
git clone https://github.com/tanishj2006/tanish-portfolio.git
cd tanish-portfolio
npm install
cp .env.example .env.local   # optional, see below
npm run dev                  # http://localhost:3000
```

Everything runs without any keys. Without them, the contact form falls back to opening your email app, and GitHub data uses the unauthenticated rate limit (with a static fallback list).

### Environment variables

| Name | Where | What for |
| --- | --- | --- |
| `NEXT_PUBLIC_WEB3FORMS_KEY` | public | Sends the contact form to my inbox |
| `GITHUB_TOKEN` | server only | Higher GitHub API rate limit (fine-grained, public repos, read-only) |
| `NEXT_PUBLIC_SITE_URL` | public | Canonical URL; defaults to `https://tanishj.dev` |
| `NEXT_PUBLIC_GSC_TOKEN` | public, production | Google Search Console verification tag |

`.env.example` explains each one.

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` / `build` / `start` | The usual Next.js commands |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint:design` | Checks every file in `src/` against the design-token rules (`scripts/lint-design.mjs`) |
| `npm run og:fonts` | Downloads the Bricolage TTF the share image needs (run once, commit the file) |
| `python3 scripts/make-portrait.py` | Rebuilds the hero's dot data (`public/me/portrait.png`) from the photo |
| `python3 scripts/make-og-portrait.py` | Rebuilds the share image's dot portrait |
| `python3 scripts/make-icons.py` | Rebuilds the favicon, Apple touch icon and `favicon.ico` |

The Python scripts need Pillow; `make-portrait.py` also needs OpenCV and NumPy.

## Project structure

```text
src/
├── app/                  routes: home, /work, /work/[slug], 404, sitemap, robots,
│                         share image (opengraph-image.tsx) and icons
├── components/
│   ├── sections/         the home page sections, in page order
│   ├── ui/               nav, dot portrait, estimator, form, palette, toggles…
│   ├── archive/          /work: list, filters and the constellation
│   ├── case/             case-study page pieces
│   ├── layout/           footer, page curtain, skip link
│   └── providers/        SmoothScroll (Lenis + GSAP ticker)
├── hooks/                active section, GSAP context, platform
└── lib/                  content and project data, GitHub fetchers, theme,
                          sound, the thread dot, canvas scenes
docs/redesign-v3.md       design system and decision log for this version
```

## License

The code is [MIT](LICENSE). My photo, the case-study writing and project screenshots are mine and not covered by it; please don't reuse them.
