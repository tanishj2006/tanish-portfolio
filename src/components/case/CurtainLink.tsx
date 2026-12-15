"use client";
// src/components/case/CurtainLink.tsx — a Link that opens with the S3 curtain
//
// The clicked element grows into the next page carrying its screenshot, the
// same transition as a card on the home deck. Modified clicks, middle clicks
// and reduced motion fall through to a plain navigation.

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { openCurtain } from "@/components/layout/PageCurtain";

export default function CurtainLink({
  href,
  src,
  className,
  children,
  ...rest
}: {
  href: string;
  src?: string;
  className?: string;
  children: ReactNode;
  "aria-label"?: string;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
}) {
  const router = useRouter();
  return (
    <Link
      href={href}
      className={className}
      {...rest}
      onClick={(e) => {
        if (
          matchMedia("(prefers-reduced-motion: reduce)").matches ||
          e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0
        )
          return;
        e.preventDefault();
        const rect = e.currentTarget.getBoundingClientRect();
        router.prefetch(href);
        void openCurtain({ rect, src }).then(() => router.push(href));
      }}
    >
      {children}
    </Link>
  );
}
