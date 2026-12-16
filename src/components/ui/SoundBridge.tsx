"use client";
// src/components/ui/SoundBridge.tsx — reads the saved sound choice and adds
// the site-wide sounds that need no section code: a soft "tock" for buttons
// and links, the light switch for Day/Night and a chime
// for "Copied"-style toasts. Section-specific sounds live in their sections.

import { useEffect } from "react";
import { sound } from "@/lib/sound";

export default function SoundBridge() {
  useEffect(() => {
    sound.init();
    const onClick = (e: MouseEvent) => {
      if (!sound.enabled) return;
      const t = (e.target as HTMLElement | null)?.closest?.(
        "a, button, [role='button'], [role='option'], [role='menuitem'], [role='radio']",
      );
      if (!t || t.closest("[data-sound-skip]")) return;
      if (t.closest("[data-theme-toggle]")) sound.switch();
      else sound.tock();
    };
    const onToast = () => sound.chime();
    document.addEventListener("click", onClick, true);
    window.addEventListener("tj:toast", onToast);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("tj:toast", onToast);
    };
  }, []);
  return null;
}
