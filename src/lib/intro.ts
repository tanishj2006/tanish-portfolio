// src/lib/intro.ts — S9 "Lights on" handshake between IntroLights (the seed
// dot and the timeline) and DotPortrait (the dots that fly into place).
//
//   <html data-intro="play">   set before paint by the theme script; hero name,
//                              copy and nav wait (CSS)
//   portrait ready             DotPortrait has its dots, held invisible
//   burst(x, y)                dots fly from that screen point to their homes
//   skip()                     everything snaps to its end state

type Fn = () => void;

let ready = false;
const readyFns = new Set<Fn>();

export const intro = {
  playing: () => typeof document !== "undefined" && !!document.documentElement.dataset.intro,
  markReady() {
    ready = true;
    readyFns.forEach((f) => f());
  },
  onReady(f: Fn) {
    if (ready) f();
    else readyFns.add(f);
    return () => readyFns.delete(f);
  },
  burst(x: number, y: number) {
    window.dispatchEvent(new CustomEvent("tj:intro-burst", { detail: { x, y } }));
  },
  skip() {
    window.dispatchEvent(new Event("tj:intro-skip"));
  },
};
