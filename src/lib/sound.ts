// src/lib/sound.ts — the site's sound, all synthesised with Web Audio
//
// No audio files: every effect is generated here, so
// there is nothing to license or download. Off by default; the visitor's
// choice is remembered. Browsers only allow audio after a click or key, so a
// remembered "on" waits for the first interaction before anything plays.
//
// Phones: a touch only counts as that interaction when the finger lifts
// (touchend / pointerup / click), never on pointerdown, and iOS pauses the
// context after an app switch or a call ("suspended" / "interrupted"). So any
// effect that finds the context asleep re-arms the unlock for the next tap.
// iPhone's silent switch still mutes web audio, as it does UI sounds.
//
//   sound.enabled / set(on) / toggle() / subscribe(fn)    the switch
//   sound.tock() switch() shimmer() whoosh() hum(p) level()
//         flap() clink() ping() pop() chime()             the effects
//
// (An ambient lo-fi loop was tried and removed: it was too loud and muddy.)

const KEY = "tj-sound";

type Fn = () => void;

let enabled = false;
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let fx: GainNode | null = null;
let noise: AudioBuffer | null = null;
const fns = new Set<Fn>();

// ── Context ───────────────────────────────────────────────────────────────
function ensure(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55; // a notch quieter after the first listen
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);
    fx = ctx.createGain();
    fx.gain.value = 1;
    fx.connect(master);
    // One second of white noise, reused by every noisy effect.
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return ctx;
}

function live(): AudioContext | null {
  if (!enabled) return null;
  if (!ctx || ctx.state !== "running") {
    armForGesture();
    return null;
  }
  return ctx;
}

// ── Building blocks ───────────────────────────────────────────────────────
function tone(
  c: AudioContext,
  { f, f2, type = "sine", at = 0, dur = 0.08, vol = 0.1, attack = 0.004 }:
  { f: number; f2?: number; type?: OscillatorType; at?: number; dur?: number; vol?: number; attack?: number },
) {
  const t = c.currentTime + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(fx!);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function burstNoise(
  c: AudioContext,
  { at = 0, dur = 0.12, vol = 0.08, type = "bandpass", f = 1200, f2, q = 0.8 }:
  { at?: number; dur?: number; vol?: number; type?: BiquadFilterType; f?: number; f2?: number; q?: number },
) {
  if (!noise) return;
  const t = c.currentTime + at;
  const s = c.createBufferSource();
  s.buffer = noise;
  const bq = c.createBiquadFilter();
  bq.type = type;
  bq.Q.value = q;
  bq.frequency.setValueAtTime(f, t);
  if (f2) bq.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(bq).connect(g).connect(fx!);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.02);
}

// ── Switch ────────────────────────────────────────────────────────────────
function emit() {
  fns.forEach((f) => f());
}

async function wake() {
  const c = ensure();
  if (!c) return;
  if (c.state !== "running") {
    // resume() has to start inside the gesture, so call it before anything
    // else. Older iOS also wants a sound started in that same gesture: one
    // silent sample does it.
    const resumed = c.resume().catch(() => undefined);
    try {
      const b = c.createBufferSource();
      b.buffer = c.createBuffer(1, 1, c.sampleRate);
      b.connect(c.destination);
      b.start(0);
    } catch {}
    await resumed;
  }
  // Still asleep (the gesture didn't count): try again on the next one.
  if (c.state !== "running" && enabled) armForGesture();
}

// Events that count as a user gesture for audio on every browser. Touch
// counts on release, so pointerdown alone never unlocks a phone.
const GESTURES = ["pointerup", "touchend", "click", "keydown"] as const;
let armed = false;
function armForGesture() {
  if (armed || typeof window === "undefined") return;
  armed = true;
  const go = () => {
    GESTURES.forEach((ev) => window.removeEventListener(ev, go, true));
    armed = false;
    if (enabled) void wake();
  };
  GESTURES.forEach((ev) => window.addEventListener(ev, go, { capture: true, passive: true }));
}

export const sound = {
  get enabled() {
    return enabled;
  },
  /** Read the saved choice (client only). Never plays anything by itself. */
  init() {
    try {
      enabled = localStorage.getItem(KEY) === "on";
    } catch {}
    if (enabled) armForGesture();
    document.addEventListener("visibilitychange", () => {
      if (!ctx) return;
      if (document.hidden) void ctx.suspend();
      // Back on the page: a phone won't resume without a gesture, so wait
      // for the next tap (desktop browsers usually resume right away).
      else if (enabled) {
        void ctx.resume().catch(() => undefined);
        armForGesture();
      }
    });
    emit();
  },
  set(on: boolean) {
    enabled = on;
    try {
      localStorage.setItem(KEY, on ? "on" : "off");
    } catch {}
    if (on) {
      // Called from a click, so the browser lets audio start now.
      void wake().then(() => sound.pop());
    } else if (ctx) {
      void ctx.suspend();
    }
    emit();
  },
  toggle() {
    sound.set(!enabled);
  },
  subscribe(f: Fn) {
    fns.add(f);
    return () => {
      fns.delete(f);
    };
  },

  // ── Effects ─────────────────────────────────────────────────────────────
  /** Button or link press. */
  tock() {
    const c = live();
    if (!c) return;
    tone(c, { f: 520, f2: 300, dur: 0.07, vol: 0.09 });
    burstNoise(c, { dur: 0.025, vol: 0.025, type: "highpass", f: 3000 });
  },
  /** Day / Night: a light switch. */
  switch() {
    const c = live();
    if (!c) return;
    burstNoise(c, { dur: 0.018, vol: 0.12, type: "bandpass", f: 2600, q: 2 });
    tone(c, { f: 180, f2: 90, dur: 0.05, vol: 0.08, type: "triangle" });
    burstNoise(c, { at: 0.045, dur: 0.02, vol: 0.06, type: "bandpass", f: 1800, q: 2 });
  },
  /** Portrait burst: dots fly out (shimmer), then land (settle). */
  shimmer(settleAfter = 0.95) {
    const c = live();
    if (!c) return;
    for (let i = 0; i < 16; i++) {
      tone(c, { f: 1200 + Math.random() * 1900, at: Math.random() * 0.32, dur: 0.09, vol: 0.022 });
    }
    burstNoise(c, { dur: 0.35, vol: 0.03, type: "bandpass", f: 900, f2: 3200, q: 0.6 });
    tone(c, { f: 150, f2: 85, at: settleAfter, dur: 0.22, vol: 0.09 });
    for (let i = 0; i < 6; i++) {
      tone(c, { f: 700 + Math.random() * 500, at: settleAfter - 0.15 + Math.random() * 0.15, dur: 0.06, vol: 0.015 });
    }
  },
  /** S3: a card dealt off the deck. */
  whoosh() {
    const c = live();
    if (!c) return;
    burstNoise(c, { dur: 0.26, vol: 0.07, type: "bandpass", f: 500, f2: 2200, q: 0.7 });
  },
  /** S4: the microscope's hum, pitched by magnification (p = 0..n). It
   *  swells while you scroll and fades a moment after you stop. */
  hum: (() => {
    let o: OscillatorNode | null = null;
    let o2: OscillatorNode | null = null;
    let g: GainNode | null = null;
    let quiet = 0;
    return (p: number) => {
      const c = live();
      if (!c) return;
      if (!o) {
        g = c.createGain();
        g.gain.value = 0;
        const lp = c.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 420;
        o = c.createOscillator();
        o.type = "sawtooth";
        o2 = c.createOscillator();
        o2.type = "sine";
        o.connect(lp);
        o2.connect(lp);
        lp.connect(g).connect(fx!);
        o.start();
        o2.start();
      }
      const f = 55 * (1 + Math.min(4, p) * 0.18);
      o.frequency.setTargetAtTime(f, c.currentTime, 0.08);
      o2!.frequency.setTargetAtTime(f * 2, c.currentTime, 0.08);
      g!.gain.setTargetAtTime(0.035, c.currentTime, 0.06);
      window.clearTimeout(quiet);
      quiet = window.setTimeout(() => {
        if (ctx && g) g.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
      }, 220);
    };
  })(),
  /** S4: a new specimen under the lens. */
  level() {
    const c = live();
    if (!c) return;
    tone(c, { f: 880, dur: 0.05, vol: 0.05, type: "triangle" });
    tone(c, { f: 1320, at: 0.03, dur: 0.06, vol: 0.03 });
  },
  /** S5: the ID card flips. */
  flap() {
    const c = live();
    if (!c) return;
    burstNoise(c, { dur: 0.16, vol: 0.09, type: "lowpass", f: 1400, f2: 500, q: 0.5 });
    tone(c, { f: 160, f2: 110, at: 0.08, dur: 0.08, vol: 0.05 });
  },
  /** S5: let go of the lanyard. */
  clink() {
    const c = live();
    if (!c) return;
    tone(c, { f: 2400, dur: 0.16, vol: 0.035, type: "triangle" });
    tone(c, { f: 3610, at: 0.01, dur: 0.12, vol: 0.02 });
  },
  /** The amber thread dot clicks into a light. */
  ping() {
    const c = live();
    if (!c) return;
    tone(c, { f: 1320, dur: 0.32, vol: 0.045 });
    tone(c, { f: 1980, dur: 0.22, vol: 0.015 });
  },
  /** ⌘K opens. */
  pop() {
    const c = live();
    if (!c) return;
    tone(c, { f: 320, f2: 640, dur: 0.07, vol: 0.07 });
  },
  /** "Copied" and other confirmations. */
  chime() {
    const c = live();
    if (!c) return;
    tone(c, { f: 988, dur: 0.38, vol: 0.04 });
    tone(c, { f: 1318, at: 0.05, dur: 0.42, vol: 0.035 });
  },
};

