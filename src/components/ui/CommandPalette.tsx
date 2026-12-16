"use client";
// src/components/ui/CommandPalette.tsx — ⌘K / Ctrl+K (or "/") to jump anywhere
//
// A small dialog: type to filter, ↑↓ to move, Enter to run, Esc to close.
// Works on every route: section jumps on another page go to "/#section".
// Desktop keyboards only in practice; phones have the nav menu.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUp,
  ArrowUpRight,
  Briefcase,
  Calculator,
  Copy,
  FlaskConical,
  Hash,
  Link2,
  Mail,
  MessageCircle,
  SunMoon,
  User,
  Volume2,
  type LucideIcon,
} from "lucide-react";
import { useSmoothScroll } from "@/components/providers/SmoothScroll";
import { whatsappHref } from "@/components/layout/SiteFooter";
import { socials } from "@/lib/content";
import { works } from "@/lib/works";
import { copyEmail, copyLink, switchTheme } from "@/lib/ui";
import { sound } from "@/lib/sound";

type Item = {
  id: string;
  group: "Jump to" | "Projects" | "Do" | "Elsewhere";
  label: string;
  hint?: string;
  keywords?: string;
  icon: LucideIcon;
  run: () => void;
};

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const { scrollTo, stop, start } = useSmoothScroll();

  const close = useCallback(() => {
    setOpen(false);
    back.current?.focus?.();
  }, []);

  const items = useMemo<Item[]>(() => {
    const section = (id: string) => () => {
      if (pathname === "/") scrollTo(`#${id}`);
      else router.push(`/#${id}`);
    };
    const ext = (href: string) => () => window.open(href, "_blank", "noopener");
    const social = (label: string) => socials.find((s) => s.label === label)?.href ?? "";
    return [
      { id: "work", group: "Jump to", label: "Selected work", icon: Briefcase, keywords: "projects portfolio", run: section("work") },
      { id: "lab", group: "Jump to", label: "The Lab", icon: FlaskConical, keywords: "experiments hackathons", run: section("lab") },
      { id: "about", group: "Jump to", label: "About me", icon: User, keywords: "who tanish bio", run: section("about") },
      { id: "contact", group: "Jump to", label: "Contact", icon: Mail, keywords: "hire email form message", run: section("contact") },
      { id: "estimate", group: "Jump to", label: "Estimate my idea", icon: Calculator, keywords: "timeline quote how long cost", run: section("inquiry") },
      { id: "all", group: "Jump to", label: "All work and repositories", hint: "/work", icon: Hash, keywords: "archive github repos", run: () => router.push("/work") },
      ...works.map<Item>((w) => ({
        id: `p-${w.id}`,
        group: "Projects",
        label: w.title,
        hint: w.year,
        icon: ArrowUpRight,
        keywords: `${w.category} ${w.stack.join(" ")} case study`,
        run: () => router.push(`/work/${w.id}`),
      })),
      { id: "copy", group: "Do", label: "Copy my email", icon: Copy, keywords: "mail address", run: () => void copyEmail() },
      { id: "wa", group: "Do", label: "Message on WhatsApp", icon: MessageCircle, keywords: "chat phone", run: ext(whatsappHref()) },
      { id: "theme", group: "Do", label: "Switch Day / Night", icon: SunMoon, keywords: "theme dark light mode", run: switchTheme },
      { id: "sound", group: "Do", label: "Sound on / off", icon: Volume2, keywords: "music audio mute ambient", run: () => sound.toggle() },
      { id: "link", group: "Do", label: "Copy link to this page", icon: Link2, keywords: "share url", run: () => void copyLink() },
      { id: "top", group: "Do", label: "Back to top", icon: ArrowUp, keywords: "scroll start", run: () => scrollTo(0) },
      { id: "gh", group: "Elsewhere", label: "GitHub", hint: "@tanishj2006", icon: ArrowUpRight, keywords: "code", run: ext(social("GITHUB")) },
      { id: "li", group: "Elsewhere", label: "LinkedIn", hint: "@tanish-jain", icon: ArrowUpRight, run: ext(social("LINKEDIN")) },
      { id: "x", group: "Elsewhere", label: "X", hint: "@tanishj52", icon: ArrowUpRight, keywords: "twitter", run: ext(social("X")) },
    ];
  }, [pathname, router, scrollTo]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return items;
    return items.filter((i) => `${i.label} ${i.hint ?? ""} ${i.keywords ?? ""} ${i.group}`.toLowerCase().includes(t));
  }, [items, q]);

  // Open: ⌘K / Ctrl+K anywhere, "/" when not typing, or the tj:palette event.
  useEffect(() => {
    const show = () => {
      back.current = document.activeElement as HTMLElement | null;
      setQ("");
      setSel(0);
      setOpen(true);
      sound.pop();
    };
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.("input, textarea, select, [contenteditable='true']");
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) close();
        else show();
      } else if (e.key === "/" && !typing && !open) {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("tj:palette", show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("tj:palette", show);
    };
  }, [open, close]);

  // While open: page scroll paused, focus in the field.
  useEffect(() => {
    if (!open) return;
    stop();
    requestAnimationFrame(() => input.current?.focus());
    return () => start();
  }, [open, stop, start]);

  // Keep the selected row in view.
  useEffect(() => {
    list.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  if (!open) return null;

  const run = (i: Item | undefined) => {
    if (!i) return;
    close();
    // After the dialog is gone, so focus and scroll belong to the page.
    requestAnimationFrame(() => i.run());
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSel((s) => (shown.length ? (s + 1) % shown.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSel((s) => (shown.length ? (s - 1 + shown.length) % shown.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(shown[sel]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") {
      // The field is the only stop; arrows move through the list.
      e.preventDefault();
    }
  };

  let lastGroup = "";
  return (
    <div className="palette-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-modal="true" aria-label="Jump anywhere" className="palette" onKeyDown={onKeyDown}>
        <div className="flex items-center gap-3 rule-b px-5">
          <span aria-hidden="true" className="palette-dot" />
          <input
            ref={input}
            // Focus on mount, so keys typed right after ⌘K land in the field.
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={shown[sel] ? `pal-${shown[sel].id}` : undefined}
            aria-autocomplete="list"
            placeholder="Jump to a section, a project, or do something…"
            className="h-14 flex-1 bg-transparent text-body text-chalk outline-none placeholder:text-ash"
          />
          <kbd className="palette-kbd">Esc</kbd>
        </div>
        <ul ref={list} id="palette-list" role="listbox" aria-label="Results" className="palette-list" data-lenis-prevent>
          {shown.length === 0 && <li className="px-5 py-6 text-caption text-ash">Nothing matches “{q}”.</li>}
          {shown.map((item, i) => {
            const head = item.group !== lastGroup;
            lastGroup = item.group;
            const Icon = item.icon;
            return (
              <li key={item.id} role="presentation">
                {head && <div className="palette-group">{item.group}</div>}
                <div
                  id={`pal-${item.id}`}
                  data-i={i}
                  role="option"
                  aria-selected={i === sel}
                  onMouseMove={() => setSel(i)}
                  onClick={() => run(item)}
                  className="palette-item"
                >
                  <Icon className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.hint && <span className="numeric text-label-sm text-ash tracking-eyebrow">{item.hint}</span>}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center gap-4 rule-t px-5 py-2.5 numeric text-label-sm text-ash tracking-eyebrow">
          <span>
            <kbd className="palette-kbd">↑</kbd> <kbd className="palette-kbd">↓</kbd> move
          </span>
          <span>
            <kbd className="palette-kbd">↵</kbd> open
          </span>
        </div>
      </div>
    </div>
  );
}
