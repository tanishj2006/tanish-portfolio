"use client";
// ⌘ on Apple keyboards, Ctrl elsewhere. Server render assumes Mac; the client
// value takes over on hydration without an effect-driven re-render.

import { useSyncExternalStore } from "react";
import { isMac } from "@/lib/ui";

const noop = () => () => {};

export function useIsMac() {
  return useSyncExternalStore(noop, isMac, () => true);
}
