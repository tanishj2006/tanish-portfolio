// src/lib/thread.ts — the amber thread
//
// One dot leaves the hero portrait and travels down the page. Each section
// it passes through owns one leg of the trip. This module is the handshake:
//
//   portrait  registers a getter for the dot's live viewport position, and
//             subscribes to `hidden` so it stops drawing the dot once a
//             section has taken it.
//   S2        owns the dot element and the render function (setRender).
//   S3, S4…   register a leg each (setLeg): an order, how far the dot has
//             travelled into that section (0..1) and where it should be.
//             S2's render walks the legs in order after its own line.
//
// The render runs on gsap.ticker only while at least one section that
// carries the dot is near the viewport (setActive with a key per section),
// so the dot never freezes because one section's range ended.
//
// Plain module state, no React: everything reads it from rAF/scroll callbacks.

import { gsap } from "@/lib/gsap";

export type ThreadAnchor = { x: number; y: number; r: number };
export type ThreadPoint = {
  x: number;
  y: number;
  /** The section is showing the dot itself (e.g. a card's own light, which
   *  tilts with the card), so the floating dot should hide. */
  docked?: boolean;
};
export type ThreadLeg = {
  /** Sections later in the page have a higher order. */
  order: number;
  /** 0 = dot still at the previous leg's end, 1 = fully arrived. */
  progress(): number;
  /** Where the dot sits in this leg, in viewport px. */
  point(): ThreadPoint | null;
};

let getAnchor: (() => ThreadAnchor | null) | null = null;
let hidden = false;
const listeners = new Set<() => void>();

let render: (() => void) | null = null;
const legs = new Map<string, ThreadLeg>();
const active = new Set<string>();
let ticking = false;

const tick = () => render?.();

function syncTicker() {
  const want = active.size > 0 && !!render;
  if (want && !ticking) gsap.ticker.add(tick);
  if (!want && ticking) {
    gsap.ticker.remove(tick);
    render?.(); // settle one last frame
  }
  ticking = want;
}

export const thread = {
  setAnchor(fn: (() => ThreadAnchor | null) | null) {
    getAnchor = fn;
  },
  anchor(): ThreadAnchor | null {
    return getAnchor ? getAnchor() : null;
  },
  get hidden() {
    return hidden;
  },
  setHidden(nextHidden: boolean) {
    if (nextHidden === hidden) return;
    hidden = nextHidden;
    listeners.forEach((l) => l());
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  setRender(fn: (() => void) | null) {
    render = fn;
    syncTicker();
  },
  setActive(key: string, on: boolean) {
    if (on) active.add(key);
    else active.delete(key);
    syncTicker();
  },
  setLeg(key: string, leg: ThreadLeg | null) {
    if (leg) legs.set(key, leg);
    else legs.delete(key);
  },
  /** Registered legs, in page order. */
  legs(): ThreadLeg[] {
    return [...legs.values()].sort((a, b) => a.order - b.order);
  },
  /** True once the dot has started on any leg after `order`. */
  beyond(order: number): boolean {
    for (const leg of legs.values()) {
      if (leg.order > order && leg.progress() > 0) return true;
    }
    return false;
  },
};
