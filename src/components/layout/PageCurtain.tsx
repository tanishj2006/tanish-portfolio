"use client";
// src/components/layout/PageCurtain.tsx — "the card grows into the page"
//
// Mounted once in the root layout, so it survives client navigation.
//
//   openCurtain({ rect, src })  a card-shaped panel (with the project's
//       screenshot) appears exactly over the clicked card and grows to fill
//       the viewport. The promise resolves when it is full, and the caller
//       navigates.
//   On the next pathname change the panel fades away, revealing the case
//   study underneath.
//
// Reduced motion never calls this (the caller checks), and if anything goes
// wrong the promise still resolves so navigation is never blocked.

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "@/lib/gsap";

type Opening = { rect: DOMRect; src?: string };

let opener: ((o: Opening) => Promise<void>) | null = null;

export function openCurtain(o: Opening): Promise<void> {
  return opener ? opener(o) : Promise.resolve();
}

export default function PageCurtain() {
  const panel = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [src, setSrc] = useState<string | undefined>();
  const open = useRef(false);
  const fromPath = useRef<string | null>(null);
  const pathname = usePathname();

  const closeRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    closeRef.current = () => {
      const el = panel.current;
      if (!el) return;
      gsap.to(el, {
        opacity: 0,
        duration: 0.55,
        delay: 0.1,
        ease: "power2.out",
        onComplete: () => {
          gsap.set(el, { display: "none" });
          open.current = false;
          setSrc(undefined);
        },
      });
    };
    const close = () => closeRef.current();

    opener = ({ rect, src: s }) =>
      new Promise<void>((resolve) => {
        const el = panel.current;
        if (!el) return resolve();
        open.current = true;
        fromPath.current = window.location.pathname;
        setSrc(s);
        gsap.killTweensOf(el);
        gsap.set(el, {
          display: "block",
          opacity: 1,
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          borderRadius: 20,
        });
        gsap.to(el, {
          left: 0,
          top: 0,
          width: window.innerWidth,
          height: window.innerHeight,
          borderRadius: 0,
          duration: 0.7,
          ease: "expo.inOut",
          onComplete: () => resolve(),
        });
        // Safety: never strand the reader behind the curtain.
        globalThis.setTimeout(() => {
          if (open.current && window.location.pathname === fromPath.current) close();
        }, 4000);
      });
    return () => {
      opener = null;
    };
  }, []);

  useEffect(() => {
    if (open.current && pathname !== fromPath.current) closeRef.current();
  }, [pathname]);

  return (
    <div ref={panel} aria-hidden="true" className="page-curtain" style={{ display: "none" }}>
      {src && (
        // A plain <img>: the file is already cached from the card, and
        // next/image's wrapper would fight the animated box.
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={img} src={src} alt="" className="h-full w-full object-cover object-top" />
      )}
    </div>
  );
}
