"use client";
// src/components/ui/TimeAgo.tsx — "2h ago", without a hydration mismatch
//
// The server (and the cached ISR page) renders a fixed date like "15 Dec",
// which stays true however long the page is cached. In the browser it
// switches to a relative time and updates every minute.

import { useSyncExternalStore } from "react";

const subscribe = (cb: () => void) => {
  const id = window.setInterval(cb, 60_000);
  return () => window.clearInterval(id);
};
const minuteNow = () => Math.floor(Date.now() / 60_000);
const serverNow = () => null;

function relative(iso: string, nowMin: number) {
  const mins = Math.max(0, nowMin - Math.floor(new Date(iso).getTime() / 60_000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return null;
}

export default function TimeAgo({ iso }: { iso: string }) {
  const now = useSyncExternalStore(subscribe, minuteNow, serverNow);
  const fixed = new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  const rel = now === null ? null : relative(iso, now);
  return <time dateTime={iso}>{rel ?? fixed}</time>;
}
