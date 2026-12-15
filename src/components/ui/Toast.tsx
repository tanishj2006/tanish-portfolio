"use client";
// src/components/ui/Toast.tsx — one short confirmation at the bottom centre
// ("Email copied"). Fired from anywhere with toast() in lib/ui.

import { useEffect, useState } from "react";

export default function Toast() {
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let t = 0;
    const on = (e: Event) => {
      setMsg((e as CustomEvent<string>).detail);
      window.clearTimeout(t);
      t = window.setTimeout(() => setMsg(null), 1800);
    };
    window.addEventListener("tj:toast", on);
    return () => {
      window.removeEventListener("tj:toast", on);
      window.clearTimeout(t);
    };
  }, []);

  return (
    <div role="status" aria-live="polite" className="toast" data-on={msg ? "" : undefined}>
      {msg && (
        <>
          <span aria-hidden="true" className="toast-dot" />
          {msg}
        </>
      )}
    </div>
  );
}
