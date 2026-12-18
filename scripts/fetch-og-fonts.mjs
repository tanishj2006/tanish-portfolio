// scripts/fetch-og-fonts.mjs — npm run og:fonts
//
// Downloads Bricolage Grotesque ExtraBold (800) as a static TTF into src/app/_og-fonts/
// for the share image. The image renderer (Satori, via next/og) cannot read
// the WOFF2 files next/font serves, and reading from disk keeps builds
// offline-safe. Run once, then commit the .ttf.
import { writeFile } from "node:fs/promises";

const OUT = new URL("../src/app/_og-fonts/BricolageGrotesque-ExtraBold.ttf", import.meta.url);
// A plain (non-browser) user agent makes Google Fonts answer with TrueType.
const css = await (
  await fetch("https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@96,800", {
    headers: { "User-Agent": "curl/8" },
  })
).text();

const urls = [...css.matchAll(/url\((https:[^)]+)\)\s*format\('(\w+)'\)/g)];
const pick = urls.find(([, , f]) => f === "truetype") ?? urls[0];
if (!pick) throw new Error(`No font URL in Google Fonts response:\n${css.slice(0, 400)}`);

const res = await fetch(pick[1]);
if (!res.ok) throw new Error(`Font download failed: ${res.status}`);
const buf = Buffer.from(await res.arrayBuffer());
if (buf.readUInt32BE(0) !== 0x00010000) throw new Error(`Not a TrueType file (format: ${pick[2]})`);
await writeFile(OUT, buf);
console.log(`Saved ${OUT.pathname.split("/src/")[1]} (${Math.round(buf.length / 1024)} KB)`);
