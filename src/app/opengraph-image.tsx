// src/app/opengraph-image.tsx
//
// The share card (WhatsApp, LinkedIn, X, Slack): the hero in one frame.
// Name and line on the left, the amber dot portrait on the right, on Night.
//
// Everything is read from disk at build time, so a deploy needs no network:
//   _og-fonts/BricolageGrotesque-ExtraBold.ttf  npm run og:fonts (once, committed)
//   _og-fonts/JetBrainsMono-Regular.ttf
//   _og/portrait-dots.png                  python3 scripts/make-og-portrait.py
// Satori (next/og) cannot read the WOFF2 files next/font serves, hence TTF.
// If the Bricolage file is missing the card still builds, set in the mono.

import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { SITE } from "@/lib/site";

export const alt = `${SITE.name}, ${SITE.jobTitle.toLowerCase()}. Built after dark. Shipped properly.`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const NIGHT = "#0B0A0F";
const PAPER = "#F2EDE4";
const MUTED = "#9C968C";
const AMBER = "#FFB547";

const PORTRAIT = { width: 470, height: 786 };

const file = (...p: string[]) => join(process.cwd(), "src/app", ...p);

export default async function Image() {
  const [display, mono, portrait] = await Promise.all([
    readFile(file("_og-fonts", "BricolageGrotesque-ExtraBold.ttf")).catch(() => null),
    readFile(file("_og-fonts", "JetBrainsMono-Regular.ttf")),
    readFile(file("_og", "portrait-dots.png")),
  ]);
  if (!display) console.warn("[og] BricolageGrotesque-ExtraBold.ttf missing; run npm run og:fonts");

  const label = {
    fontFamily: "JetBrains Mono",
    fontSize: 17,
    letterSpacing: 3,
    color: MUTED,
  } as const;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: NIGHT,
          fontFamily: "Bricolage",
          color: PAPER,
        }}
      >
        <img
          src={`data:image/png;base64,${portrait.toString("base64")}`}
          width={PORTRAIT.width}
          height={PORTRAIT.height}
          alt=""
          style={{ position: "absolute", right: 36, top: 34 }}
        />

        <div
          style={{
            position: "absolute",
            left: 72,
            top: 64,
            bottom: 60,
            width: 640,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, ...label }}>
            <div style={{ width: 9, height: 9, borderRadius: 9, background: AMBER }} />
            BASED IN MUMBAI · WORKING WORLDWIDE
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 100, lineHeight: 1, letterSpacing: -3, whiteSpace: "nowrap" }}>
              Tanish Jain
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                marginTop: 26,
                fontSize: 46,
                lineHeight: 1.08,
                letterSpacing: -1,
              }}
            >
              <span>Built after dark.</span>
              <span style={{ display: "flex" }}>
                <span style={{ color: AMBER }}>Shipped</span>&nbsp;properly.
              </span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "baseline", gap: 28 }}>
            <div style={{ display: "flex", fontSize: 34, letterSpacing: -0.5 }}>
              tanish<span style={{ color: AMBER }}>.</span>dev
            </div>
            <div style={label}>FULL-STACK DEVELOPER</div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        ...(display ? [{ name: "Bricolage", data: display, style: "normal" as const, weight: 800 as const }] : []),
        { name: "JetBrains Mono", data: mono, style: "normal", weight: 400 },
      ],
    },
  );
}
