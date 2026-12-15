// src/lib/estimate.ts — Tanish's timeline table for the S7 estimator
//
// The AI only picks items from these lists; every number comes from here.
// Days are calendar days of work. "other" (base or add-on) carries no time:
// it is flagged for Tanish to estimate on a call.

export type BaseId = "landing" | "business" | "store" | "app" | "other";
export type AddonId =
  | "payments"
  | "auth"
  | "admin"
  | "booking"
  | "cms"
  | "multilingual"
  | "integration"
  | "inventory";

export const BASES: { id: BaseId; label: string; min: number; max: number; formType: string }[] = [
  { id: "landing", label: "Landing page", min: 3, max: 5, formType: "Website" },
  { id: "business", label: "Business website", min: 11, max: 18, formType: "Website" },
  { id: "store", label: "Online store", min: 21, max: 35, formType: "Online store" },
  { id: "app", label: "Web app / SaaS", min: 42, max: 84, formType: "Web app" },
  { id: "other", label: "Something else", min: 0, max: 0, formType: "Something else" },
];

export const ADDONS: { id: AddonId; label: string; min: number; max: number }[] = [
  { id: "payments", label: "Payments", min: 3, max: 5 },
  { id: "auth", label: "Login / accounts", min: 5, max: 7 },
  { id: "admin", label: "Admin dashboard", min: 7, max: 14 },
  { id: "booking", label: "Bookings", min: 5, max: 7 },
  { id: "cms", label: "Blog / CMS", min: 3, max: 5 },
  { id: "multilingual", label: "Multilingual", min: 3, max: 5 },
  { id: "integration", label: "WhatsApp / integrations", min: 2, max: 4 },
  { id: "inventory", label: "Inventory / billing", min: 5, max: 7 },
];

export const BASE_IDS = BASES.map((b) => b.id);
export const ADDON_IDS = ADDONS.map((a) => a.id);

export type Estimate = {
  min: number;
  max: number;
  /** "3–5 days" or "about 4–6 weeks". Null when only custom work is picked. */
  label: string | null;
  lines: { label: string; range: string }[];
  custom: boolean;
};

const range = (min: number, max: number) => {
  if (max <= 6) return `${min}–${max} days`;
  const w = (d: number) => Math.round((d / 7) * 2) / 2;
  const a = w(min);
  const b = Math.max(a + 0.5, w(max));
  return `${a}–${b} weeks`;
};

export function estimate(base: BaseId | null, addons: AddonId[], other: boolean): Estimate | null {
  if (!base) return null;
  const b = BASES.find((x) => x.id === base);
  if (!b) return null;
  const picked = ADDONS.filter((a) => addons.includes(a.id));
  const custom = base === "other" || other;
  if (base === "other") {
    return { min: 0, max: 0, label: null, lines: [], custom: true };
  }
  const min = b.min + picked.reduce((s, a) => s + a.min, 0);
  const max = b.max + picked.reduce((s, a) => s + a.max, 0);
  return {
    min,
    max,
    label: max <= 6 ? range(min, max) : `about ${range(min, max)}`,
    lines: [{ label: b.label, range: range(b.min, b.max) }, ...picked.map((a) => ({ label: a.label, range: `+ ${range(a.min, a.max)}` }))],
    custom,
  };
}
