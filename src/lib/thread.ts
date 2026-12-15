// src/lib/thread.ts — the amber thread
//
// One dot leaves the hero portrait and travels down the page (S2 onward).
// The portrait owns that dot while it is home; the section that carries it
// owns it once it leaves. This tiny store is the handshake between them:
//
//   portrait  registers a getter for the dot's live viewport position, and
//             subscribes to `hidden` so it stops drawing the dot once a
//             section has taken it.
//   section   reads the anchor every scroll frame and flips `hidden`.
//
// Plain module state, no React: both sides read it from rAF/scroll callbacks.

export type ThreadAnchor = { x: number; y: number; r: number };

let getAnchor: (() => ThreadAnchor | null) | null = null;
let hidden = false;
const listeners = new Set<() => void>();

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
  setHidden(next: boolean) {
    if (next === hidden) return;
    hidden = next;
    listeners.forEach((l) => l());
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};
