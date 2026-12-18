# Portfolio v3 redesign plan

Branch: `redesign/v3` (main stays live and untouched until we merge).
Design canvas: https://claude.ai/artifact/SM9166uprjfBvFwutm2vHV (boards "Plan · …").

## Direction
Concepts kept: **1** Shader Portrait, **4** City‑light Portrait, **7** Holo ID Card, **8** Infinite Zoom.
Dropped: 2 (3D world), 3 (city after dark), 5 (workbench), 6 (compile).

Positioning line: **"Based in Mumbai, working worldwide."**
Project copy never describes the work by place.

## Design system

### Night (default)
| Token | Hex | Use |
|---|---|---|
| night | #0B0A0F | page background, ~80% |
| raised | #17151D | cards, panels |
| paper | #F2EDE4 | primary text |
| muted | #9C968C | secondary text (7:1 on night) |
| amber | #FFB547 | the only accent: lights, links, CTA |
| ember | #FF6B4A | cursor + hover only, ~2% |

### Day (toggle)
| Token | Hex | Use |
|---|---|---|
| paper | #F2EDE4 | background |
| ink | #15131A | text, portrait dots |
| brass | #96520A | accent (≈5:1 on paper) |
| stone | #6B665E | secondary text |
| ember | #E0502F | cursor + hover |

Holo foil (cards only): amber → ember → #B9A6FF sheen, shown on tilt, never a fill.

### Type
- Display: Bricolage Grotesque 800 (replaces Syne)
- Body: Inter (replaces Inter Tight)
- Labels: JetBrains Mono (kept)

### Rules
- Every section is dark in Night mode; Day mode flips the whole site.
- All text is server‑rendered HTML. Canvas/WebGL only decorates (SEO/AEO work stays intact).
- `prefers-reduced-motion`: every effect has a static end state.
- Heavy effects load after first paint; DPR capped at 1.5; simpler variants on mobile.
- Budget: LCP < 2.5s on 4G, CLS 0, no new dependency without a reason written here.

## Sections and build order
Each section: plan → approval → build → review → commit.

| # | Section | Concept | Status |
|---|---|---|---|
| S0 | Foundation: tokens, fonts, Day/Night pill switch, nav, cursor | — | built, in review |
| S1 | Hero + first‑visit loader: amber dot portrait, giant name, glitch | 4 + 1 | built, in review |
| S2 | How I work: amber thread dot falls from the portrait, pinned statement + dot city lighting left→right, steps threaded by the line | 4 | built, in review |
| S3 | Selected work: pinned holo card deck (deal to the left), text column swaps, tilt + warm gold foil, thread dot in each card's status light, card grows into the case study | 7 + 1 | built, in review |
| S4 | The Lab as a microscope: full-bleed living dot specimens, round lens, HUD (×1→×256), specimen labels, repo constellation | 8 | built, in review |
| S5 | About: ID card on a Verlet lanyard (swing in, drag/throw, click to flip to stack), holo foil, thread dot docks as the Available light | 7 | built, in review |
| S6 | Currently: scroll-following ticker (reverses on scroll up) + Now building / live last commit / local time | — | built, in review |
| S7 | Contact: headline reveal, magnetic Email/Copy/WhatsApp, thread dot finale as the availability light, idea→timeline estimator (Gemini picks, Tanish's table times), Web3Forms form prefilled, dotted tanish.dev footer | 4 | built, in review |
| S8 | Site‑wide: ⌘K palette, right‑click menu, perf/a11y/SEO pass | — | planned |
| S9 | First‑visit intro: "tanish" in a script font, line in from the left edge, swirl out to the right | — | paused, font to pick |

## Decisions log
- 2026‑12‑15 Lab section stays dark; light mode is a switch instead.
- 2026‑12‑15 Switch = pill in nav with sliding moon/sun knob. Default: system setting, else visitor local time (night 19:00–07:00); choice remembered. Circle‑wipe transition from the switch.
- 2026‑12‑15 Photo: arms‑folded photo (green wall), background removed, rendered as dots.

## Open
- Final photo (current one works; a plain dark top would make the face read stronger).
- New dependencies (npm installs run on Tanish's machine): likely none for S0–S2.
- 2026‑12‑15 S0: grain kept, Night only. Nav: WORK · LAB · ABOUT · CONTACT (LAB → #manifesto, ABOUT → #stack until S4/S5). Theme default = saved choice, else system setting (browsers can't report "no preference", so the local‑time fallback was dropped). Radius scale restored to normal; v2 radius lint rule removed.
- 2026‑12‑15 S1: tagline "Built after dark / in daylight. Shipped properly."; crop head to waist; first‑visit loader 000→100; SEO lede kept under tagline. Portrait anchored on the head (photo leans left): head at 70% (lg) / 64% (xl). Source photo in assets/me/ (not served); dot data public/me/portrait.png from scripts/make-portrait.py.
- 2026‑12‑15 S1 revision: portrait further right (72% xl / 76% lg); solid silhouette under dots (name passes behind); scatter + 0→100 counter removed, replaced by "lights on" sweep. Hover now opens a soft lens showing the real colour photo (public/me/photo.webp) instead of scattering. Native cursor hidden; ember dot + ring (text fields keep I‑beam).
- 2026‑12‑15 Signature intro: first visit only (head script sets data-intro="play"), real signature traced to 10 strokes (src/lib/signature.ts, scripts/trace-signature.py), ~2s draw, curtain lifts when signature done + fonts/portrait/photo loaded (cap 4s), skip with click/Esc/Enter. Reduced motion: no intro.
- 2026‑12‑15 Hero scenes: click/tap/Enter cycles portrait → real photo (mosaic resolve) → </> → brain → globe → portrait, ~1.15s burst‑and‑swirl morph; "click me" hint only. Hover scatter is back in every dot scene; in the portrait the silhouette gets a soft hole so the name shows through. Photo lens removed. Canvas bleeds past the figure (no clipped "box"). Real‑photo scene is provisional, Tanish to confirm after seeing it.
- 2026‑12‑15 Signature intro paused and moved to S9 (last). Traced‑signature version rejected; next attempt uses a script font chosen by Tanish.
- 2026‑12‑15 Hero scenes revised: real‑photo and brain scenes removed (photo.webp deleted). Now portrait → </> → globe. Both are real 3D: </> is the mono face extruded into three dot layers and gently turns; the globe is latitude + longitude lines of dots, slowly spinning, depth‑shaded. Fixed the squashed figure (base `canvas { max-width:100% }` was capping the bleeding canvas).
- 2026‑12‑15 Scenes dropped (code + globe didn't land). Final hero interaction: hover scatter, click/tap/Enter = full burst that flies back into the same portrait (~1.15s). "click me" hint removed.
- 2026‑12‑15 Hero signed off. The red "1 Issue" badge was a hydration warning caused by a browser extension (`bis_skin_checked`), not the site.
- 2026‑12‑15 S2 built (option C). One chest dot leaves the portrait (src/lib/thread.ts handshake), drops on a scroll‑scrubbed curve and lands before the statement with a ring. Desktop pins ~180vh: words fill, a seeded generic dot skyline (src/lib/skyline.ts, ~300 windows, no landmarks) lights left→right a beat behind. After the pin the dot becomes the head of the amber line beside steps 01–04, lighting each row. Statement leans with scroll speed (max 4°). Mobile: no pin. Reduced motion / high contrast: static, fully lit, no dot. Manifesto section and copy removed; nav LAB → #how-i-work until S4. Plan: the thread continues through later sections, decided per section, ending at the Contact availability dot.
- 2026‑12‑15 S2 skew removed (wobbled while pinned). Replaced with filament warm‑up (each word dim → brief amber → cream via --heat + color-mix) and a slow ±12px drift over the pin. Skew version kept at tag s2-skew.
- 2026‑12‑15 Fix: the build dropped .filament (calc() inside color-mix), so words never warmed. --heat is now a % tweened directly. Hold at pin end lengthened so the last word cools before release. Verified in Tanish's Chrome via Claude in Chrome: fall, filament, city, thread line, Day mode.
- 2026‑12‑15 S3 built. Five projects (same order), Urban Incident Response now has a screenshot (public/work/urban-incident.webp). Desktop: pinned deck, each scroll step deals the front card off left, text column crossfades; front card tilts ≤8° with a warm white‑gold foil (no rainbow); the thread dot leaves the S2 line and sits in each card's status light, hopping as cards are dealt (thread.ts now has a shared ticker + `next` leg). Click: PageCurtain grows the card to full screen, then the case study opens and the curtain fades. Mobile: horizontal snap deck. Reduced motion: list + plain links. Shader melt dropped (WebGL cost). Note: the CSS build silently keeps the last good stylesheet when a rule fails to compile (calc in color-mix, var() inside multi‑layer background lists) — avoid both. Verified in Tanish's Chrome.
- 2026‑12‑15 S3 fix: dot no longer detaches when the card tilts. At rest the thread 'docks' (the card's own status light turns amber and tilts with it, floating dot hides); the floating dot only travels/hops. Note: CSS edits sometimes take a while to reach the dev server; verify the served stylesheet before assuming a compile problem.
- 2026‑12‑15 S4 built. Levels: OceanFIR (SIH, screenshot), Aura Assistant (screenshot), StreamVerse (dot-art Gujarati words), Visual Product Search (dot-art scan frame), Everything else (21 repos → GitHub). Each level is the same 16:9 box (3:4 on phones) scaled by 4^(p−i) about the vanishing point (72%,60% desktop / 50%,75% phones), so the next level always sits exactly in the window. Text fades unless the level is home; the waiting level gets a thin amber edge. thread.ts now has ordered legs (setLeg/legs/beyond); S3's light turns off once the dot leaves for S4. Nav LAB → #lab. Dev note: edits written in place to globals.css from the VM are not always picked up by the dev server; appending a newline triggers a rebuild.
- 2026‑12‑15 S4 fix: on the last level the dot leaves the vanishing point and settles as the amber full stop after "Everything else" (data-lab-end).
- 2026‑12‑15 S4 rebuilt as a microscope (Tanish: screenshots looked bad, too similar to S3). Screenshots removed. No cards: each level is a full-bleed living dot specimen (src/lib/labScenes.ts): OceanFIR radar sweep + oil slick + ship track with AIS gap; Aura stadium bowl with crowd density by section (lens = pitch); StreamVerse Gujarati words flowing into six intent clusters; Visual Product Search brackets locking on, scan line, one matched product; Archive = constellation of 21 repos, hover names a star, click opens it. Round lens (next level clipped to a circle that opens as you dive), fixed HUD ring/ticks/crosshair, MAG ×1→×256 + FIELD readout top-right. Specimen labels with corner ticks. Only the home specimen animates; cursor scatters its dots. Reduced motion: stacked still specimens.
- 2026‑12‑15 S5 built; Stack section removed (its ledger now lives on the card's back). Copy: no college name, no research paper. Two photo candidates (public/me/id-a.webp cutout, id-b.webp selfie), ?photo=b to compare; remove the switch once Tanish picks. Drag is clamped to the lanyard's reach and throw speed capped (an overstretched rope flung the card). Nav ABOUT → #about.
- 2026‑12‑15 S5: photo B chosen (public/me/id.webp), switch + photo A removed. Card foil cut to 35%. Drag now spring-follows the cursor (no hard pin), can't go above the anchor, throw speed capped lower, card rotation clamped ±35° and eased.
- 2026‑12‑15 S6 built. ScrollTicker (gsap.ticker, speed from scroll velocity, flips direction on scroll up, slows on hover, paused off screen, still under reduced motion). Last commit: src/lib/github.ts, server fetch of the most recently pushed public non-fork repo + its newest commit, revalidate 600s, optional GITHUB_TOKEN env, hides on failure; TimeAgo renders a fixed date on the server and "17h ago" in the browser (no hydration mismatch). Copy: "A SaaS product for a client, plus websites, online stores and my own side projects." + "Usually replies within a day." Removed unused Marquee and SystemsStatus.
- 2026‑12‑15 S7 built; Outro removed. Estimator: src/lib/estimate.ts (Tanish's table: landing 3–5d, business 1.5–2.5w, store 3–5w, app 6–12w; add-ons payments, login, admin, bookings, CMS, multilingual, integrations, inventory; "Something else"/"Other" carry no time and are flagged for a call), /api/estimate (Gemini classifies only: enums via responseSchema, 600 chars, 6 req/10 min/IP best effort, 10s timeout; 503 without GEMINI_API_KEY → manual checklist). "Ask for a quote" fills InquiryForm (type chips + brief) via window event tj:quote. Env to set in Vercel: GEMINI_API_KEY (+ optional GEMINI_MODEL), NEXT_PUBLIC_WEB3FORMS_KEY for the form (else mailto fallback). WhatsApp +91 9145245038 with a prefilled hello. Thread dot ends docked as the pulsing availability light.
- 2026‑12‑15 S7 tweaks: Send button now sits level with the bottom of the estimate panel (form flex-1, submit row mt-auto, brief 4 rows). Footer theme switch removed (the nav already has one).

### S8 decisions (2026-12-16)
- Approved plan order: mobile → performance → accessibility → SEO → ⌘K palette → right-click menu.
- Right-click menu: build. Résumé: skip for now (add to ⌘K once updated). LinkedIn: https://www.linkedin.com/in/tanish-jain-7b37032bb/
- `next build` runs on Tanish's Mac via device shell (approved).
- Nav highlight fix: useActiveSection now recomputes on scroll (rAF) with a reading line at 1/3 viewport; IntersectionObserver missed top-crossings, so Contact showed ABOUT and Work showed nothing.
- S8 Part C (mobile, 393px) fixes: S2 hanging bullet (dot travels in the margin), S3 swipe hint + progress dots, S5 short rope/30rem stage on phones + "Swing it · tap to flip" on touch + vertical swipe on card scrolls page (pointercancel never flips), S7 estimator fixed height lg+ only, message box h-36 below lg, availability light centred on first line.
- Hero (below lg only): TANISH on top, portrait below-left, JAIN beside the head (no overlap), then copy; headline peeks on first screen. Desktop unchanged.
- Thread on phones: mid-flight leg endpoints are clamped to the screen (<768px) and the S5 trip ends when the ID card is at 60% of the screen, so the dot rides down to the card instead of vanishing.
- Tablets: hero 48–64rem uses a bigger portrait (min(60svh,40rem)) and smaller name (min(16vw,22vh)) so JAIN sits beside the head; contact estimator + form side by side only at xl (1280px+), stacked below (iPad Pro 13 included).
- S8 Part D (Lighthouse mobile baseline: Perf 84, A11y 97, BP 96, SEO 100; LCP 3.9s, CLS 0.116): hero entrance moved from GSAP to CSS keyframes (runs from first paint); DotPortrait canvas gets its bleed box in CSS (no shift); Vercel Analytics only renders on Vercel; "Open case study" links get per-project aria-labels; security headers (XFO, nosniff, Referrer-Policy, COOP, Permissions-Policy) in next.config. Contrast flags on S2's dimmed words are the intentional scroll reveal; left as is.
- S8 Part E: keyboard focus on a hidden Work card or Lab specimen scrolls the pinned timeline to it (focus-visible only). Contrast checked: all text tokens >= 4.5:1 in Night and Day (lowest: brass on raised paper 4.69).
- S8 Part F: meta description now 'based in Mumbai, working worldwide…'; robots disallows /api/; home reads the live GitHub repo list (same as /work) so Works/Lab counts and the constellation match the archive (24).

### S8.5 Inner pages (2026-12-16)
- Shared: NavBar takes base="/" + current; SiteFooter (dotted wordmark + row, optional contact strip) used by Contact and inner pages.
- Case pages (/work/[slug]): opening screenshot in a card frame (the S3 curtain grows into it), kind + title + summary, facts strip (role, year, stack, links with live light), story in three parts (lib/caseStudies.ts), extra screens with scroll reveal, next project via CurtainLink, footer with contact strip.
- Copy rewritten in plain words (works.ts summaries for Jay Laxmi, Ambika, JurisBridge; caseStudies.ts). No invented numbers; figures only from the live sites (7,360 fixtures; 3.76%; SEBI 91/100).
- Screens captured from the live sites (desktop, 1400x788 WebP): jaylaxmi x3, ambika x3, nine x3. JurisBridge + Urban Incident screens to come from Tanish.
- /work: "Everything I've built." header, featured case rows with cursor-following screenshot (fine pointers; thumbnails on phones), repositories list with language chips and a sticky constellation (row hover lights its star, star hover names it).
- X-Frame-Options SAMEORIGIN (was DENY) so the site can frame itself for responsive checks; other sites still blocked.
- DotWordmark skips building at width 0 (threw during page transitions).
- S8 A+B: ⌘K/Ctrl+K or "/" command palette (jump to sections, projects, copy email, WhatsApp, theme, copy link, socials; works on every route), custom right-click menu on fine pointers (native menu kept on links, images, fields, selected text), toast for copy confirmations, footer hint "Press ⌘K to jump anywhere". Cross-page section jumps land correctly (SmoothScroll resizes Lenis after the pin refresh before scrolling to the hash).
- Copy fixes: Jay Laxmi catalogue kept up to date by owner and Tanish together; JurisBridge has one persona (Tenant / Renter).
- Address bar stays clean on the home page: in-page jumps no longer push #section; deep links (/#contact) still land, then the hash is removed with replaceState.

### S9 "Lights on" intro (2026-12-16)
- Signature intro dropped (SignatureIntro.tsx, signature.ts and .sig-* CSS removed).
- First visit to "/" (no hash), every 30 days, never under reduced motion: theme script sets <html data-intro="play"> (5s fail-safe). IntroLights shows one amber seed dot at screen centre, one beat + ring, then bursts; DotPortrait (held invisible until then) flies every dot from the seed along a curve to its home, face first, silhouette fading in last. Name rises ~250ms after the burst (data-intro="name"), nav + copy ~450ms after. Click/tap/key/wheel skips. Scroll locked via Lenis while playing. Copy stays at opacity .01 under the intro so LCP is unaffected.
- Intro fix: theme/intro script is now a raw inline <script> in <head> (next/script beforeInteractive ran it after first paint via self.__next_s, so the hero flashed before the intro and Day visitors could get a Night flash). An .intro-cover blacks out the hero copy while it plays (copy stays at opacity .01 underneath for LCP); portrait and name are lifted above it and drop back only after the cover fades (delayed z-index transition).

### Sound (2026-12-16)
- lib/sound.ts: everything synthesised with Web Audio (no files). Off by default, saved in localStorage "tj-sound"; a saved "on" waits for the first click/key (autoplay rules). Pauses with the tab.
- SoundToggle (speaker pill with dancing bars) next to Day/Night; also in ⌘K and the right-click menu. Spotify "now playing" dropped by Tanish.
- Effects: tock on buttons/links (SoundBridge, capture listener), light-switch on Day/Night, chime on toasts, pop on ⌘K, shimmer + settle on the portrait burst (and the intro assembly), whoosh per S3 card dealt, Lab hum pitched by magnification (fades when scrolling stops) + click per specimen, ID card flap and lanyard clink, ping when the thread dot docks.
- Ambient: generative lo-fi pad (Fmaj7 Em7 Dm7 Cmaj7, 4.8s per chord, low-passed detuned saws, soft sine root, vinyl crackle), very quiet, plays while sound is on.
- Ambient loop removed (too loud, distorted on Tanish's listen). Master volume 0.9 → 0.55. Turning sound off now suspends the audio context.
- Nav search pill ([Search ⌘K], icon + shortcut only below xl, hidden on phones) opens the command palette, so visitors discover it from the top of the page.
- Hero: on desktop the copy column lets the pointer through (links still clickable), so the giant J's hover glitch works under the headline.
- 2026‑12‑18 Estimator AI removed (Tanish: the free Gemini tier fails too often; the AI intake goes on the future agency site instead). Deleted /api/estimate and the idea box / "Read my idea" button; the estimator is now chips → dot timeline → "Ask for a quote", which prefills the form with the picks, the estimate and an "About the idea:" line for the visitor to finish. To keep the xl columns level: estimate panel 19rem → 25rem, form message box 9 → 6 rows (measured 687px vs 687px at 1512 wide). GEMINI_API_KEY is no longer used; remove it from Vercel.
- 2026‑12‑18 Fix: phones couldn't scroll after the first-visit intro (reported by a friend; refresh fixed it). IntroLights' effect runs before SmoothScroll's, so stop() found no Lenis yet and set html overflow: clip; start() later only restarted Lenis and never cleared it. Desktop kept working because Lenis scrolls the wheel programmatically; touch uses native scrolling and was blocked. start() now always clears the fallback lock.
- 2026‑12‑18 Favicon + share image + README for v3. Favicon: dot-matrix "t" with the amber full stop (scripts/make-icons.py → icon.svg, apple-icon.png 180, favicon.ico 32/48; shapes only, no font). Share image: name, "Built after dark. Shipped properly." and tanish.dev on the left, amber dot portrait on the right (scripts/make-og-portrait.py, 54 cols, gamma 0.8 so the face reads at WhatsApp's ~300px), Bricolage 800 + JetBrains Mono read from disk; `npm run og:fonts` fetches the Bricolage TTF once (falls back to mono if missing). README rewritten for v3. Removed the Create Next App SVGs, the Syne TTF and the committed "Claude outputs" scratch folder (now gitignored).
- 2026‑12‑18 Phone pass (branch fix/mobile), from Tanish's iPhone test. (1) Lenis now drives touch too (syncTouch, lerp 0.085, 1:1 finger, allowNestedScroll) and ScrollTrigger ignores toolbar resizes: native iOS scrolling ran on its own thread, so pins snapped, the thread dot stepped, and Safari's toolbar resized the pinned Lab mid-scroll (likely the half-cut "Browse on GitHub"). The work deck keeps native sideways swipes (data-lenis-prevent-horizontal); the ID card keeps native touch (data-lenis-prevent-touch). (2) Sound: phones only grant audio on touch release, but the unlock listened for pointerdown, so a saved "on" never started and app switches left it asleep; unlock now listens to pointerup/touchend/click/keydown, plays a silent sample (old iOS) and re-arms whenever an effect finds the context asleep. iPhone's silent switch still mutes web audio. (3) How I Work pins on phones too (+=150%). (4) Footer wordmark: a cleared band above the x-height keeps the i's dot apart from its stem at 5px dot rows. (5) "Hover a star" hints are mouse-only; on /work the first tap names a star, the second opens it.
- 2026‑12‑18 Phone pass 2 (Android). Selected Works trapped vertical swipes: Lenis's CSS gives [data-lenis-prevent-*] `overscroll-behavior: contain`, so a vertical swipe the browser handed to the horizontal deck never reached the page. `.lenis .work-deck { touch-action: pan-x }` now keeps native for sideways swipes only and leaves vertical ones to Lenis. Home Lab stars: tap names a star, a second tap opens it (they were hover-only); touch hint added.
