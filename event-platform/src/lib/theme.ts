import type { FontKey } from "@/lib/validations/landing";

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// WCAG contrast ratio: 4.5 or more is comfortable for body text
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Text colour that stays readable on top of a given background colour
export function readableTextColor(bg: string): string {
  return contrastRatio(bg, "#ffffff") >= contrastRatio(bg, "#0f172a") ? "#ffffff" : "#0f172a";
}

export const PALETTES = [
  { name: "Ocean", primary: "#2563eb", background: "#ffffff", text: "#0f172a" },
  { name: "Sunset", primary: "#ea580c", background: "#fffaf5", text: "#1c1917" },
  { name: "Forest", primary: "#15803d", background: "#f7fdf9", text: "#052e16" },
  { name: "Violet", primary: "#7c3aed", background: "#faf8ff", text: "#1e1b4b" },
  { name: "Rose", primary: "#e11d48", background: "#fff7f8", text: "#4c0519" },
  { name: "Midnight", primary: "#38bdf8", background: "#0b1220", text: "#e2e8f0" },
];

// The CSS variables (--font-ev-*) are defined by the classes in lib/fonts.ts
export const FONT_STACKS: Record<FontKey, string> = {
  inter: "var(--font-ev-inter), system-ui, sans-serif",
  poppins: "var(--font-ev-poppins), system-ui, sans-serif",
  playfair: "var(--font-ev-playfair), Georgia, serif",
  space: "var(--font-ev-space), system-ui, sans-serif",
};
