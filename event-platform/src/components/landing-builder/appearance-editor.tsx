"use client";

import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { PALETTES, FONT_STACKS, contrastRatio, readableTextColor } from "@/lib/theme";
import {
  FONT_KEYS,
  FONT_LABELS,
  TEMPLATES,
  type FontKey,
  type TemplateKey,
  type Theme,
} from "@/lib/validations/landing";

type Props = {
  template: TemplateKey;
  theme: Theme;
  onTemplate: (t: TemplateKey) => void;
  onTheme: (patch: Partial<Theme>) => void;
};

const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none " +
  "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

function ColorInput({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <FormField label={label} htmlFor={id}>
      <div className="flex items-center gap-2">
        <input id={id} type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-12 cursor-pointer rounded-md border bg-transparent p-1" />
        <span className="font-mono text-xs text-muted-foreground">{value}</span>
      </div>
    </FormField>
  );
}

export function AppearanceEditor({ template, theme, onTemplate, onTheme }: Props) {
  const lowContrast = contrastRatio(theme.text, theme.background) < 4.5;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm font-medium leading-none">Template</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {TEMPLATES.map((t) => (
            <button
              key={t.key}
              type="button"
              aria-pressed={template === t.key}
              onClick={() => onTemplate(t.key)}
              className={`rounded-lg border p-4 text-left transition-colors hover:bg-muted/50 ${template === t.key ? "border-primary ring-2 ring-primary/30" : ""}`}
            >
              <p className="font-semibold">{t.label}</p>
              <p className="text-sm text-muted-foreground">{t.description}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium leading-none">Colour palette</p>
        <div className="flex flex-wrap gap-2">
          {PALETTES.map((p) => (
            <Button key={p.name} type="button" variant="outline" size="sm" className="gap-2" onClick={() => onTheme({ primary: p.primary, background: p.background, text: p.text })}>
              <span className="flex">
                {[p.primary, p.background, p.text].map((c) => (
                  <span key={c} className="-ml-1 h-4 w-4 rounded-full border first:ml-0" style={{ background: c }} />
                ))}
              </span>
              {p.name}
            </Button>
          ))}
        </div>
        <div className="grid gap-4 pt-2 sm:grid-cols-3">
          <ColorInput id="c-primary" label="Accent colour" value={theme.primary} onChange={(v) => onTheme({ primary: v })} />
          <ColorInput id="c-bg" label="Background" value={theme.background} onChange={(v) => onTheme({ background: v })} />
          <ColorInput id="c-text" label="Text colour" value={theme.text} onChange={(v) => onTheme({ text: v })} />
        </div>
        {lowContrast && (
          <p role="alert" className="rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
            Text and background colours are too similar, so the page may be hard to read. Pick colours that contrast more.
          </p>
        )}
      </div>

      <FormField label="Font" htmlFor="font">
        <select id="font" className={`${selectClass} max-w-xs`} value={theme.font} onChange={(e) => onTheme({ font: e.target.value as FontKey })}>
          {FONT_KEYS.map((k) => (
            <option key={k} value={k}>
              {FONT_LABELS[k]}
            </option>
          ))}
        </select>
      </FormField>

      {/* Live sample of the chosen look (the full page is in Preview) */}
      <div className="rounded-lg border p-5" style={{ background: theme.background, color: theme.text, fontFamily: FONT_STACKS[theme.font] }}>
        <p className="text-xs uppercase tracking-wide" style={{ opacity: 0.6 }}>Sample</p>
        <p className="mt-1 text-2xl font-bold">Your event headline</p>
        <p className="mt-1 text-sm" style={{ opacity: 0.8 }}>This is how text will look on your page.</p>
        <span className="mt-3 inline-block rounded-md px-4 py-2 text-sm font-semibold" style={{ background: theme.primary, color: readableTextColor(theme.primary) }}>
          Register now
        </span>
      </div>
    </div>
  );
}
