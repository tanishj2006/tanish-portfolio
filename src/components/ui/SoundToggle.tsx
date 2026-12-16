"use client";
// src/components/ui/SoundToggle.tsx — the speaker switch beside Day/Night
//
// Off by default. When on, three small bars dance (CSS) so it is obvious
// sound is playing. State lives in lib/sound.ts.

import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { sound } from "@/lib/sound";

export default function SoundToggle() {
  const on = useSyncExternalStore(sound.subscribe, () => sound.enabled, () => false);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label="Sound"
      title={on ? "Sound on" : "Sound off"}
      data-sound-skip
      onClick={() => sound.toggle()}
      className="group inline-flex h-11 items-center"
    >
      <span className="sound-pill" data-on={on || undefined}>
        {on ? (
          <Volume2 className="size-3.5" strokeWidth={2} aria-hidden="true" />
        ) : (
          <VolumeX className="size-3.5" strokeWidth={2} aria-hidden="true" />
        )}
        <span aria-hidden="true" className="sound-bars">
          <i />
          <i />
          <i />
        </span>
      </span>
    </button>
  );
}
