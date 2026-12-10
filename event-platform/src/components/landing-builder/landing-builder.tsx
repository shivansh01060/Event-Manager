"use client";

import { useState, useTransition } from "react";
import { saveLandingPage } from "@/lib/actions/landing";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AppearanceEditor } from "@/components/landing-builder/appearance-editor";
import { ImageField } from "@/components/landing-builder/image-field";
import { SectionEditor } from "@/components/landing-builder/section-editors";
import {
  SECTION_LABELS,
  SECTION_TYPES,
  emptyContent,
  type LandingIssue,
  type PageSettings,
  type SectionContent,
  type SectionRow,
  type SectionType,
  type TemplateKey,
  type Theme,
} from "@/lib/validations/landing";

// A section while it is being edited. `id` is missing until the first save.
type BuilderSection = {
  uid: string;
  id?: string;
  type: SectionType;
  title: string;
  is_visible: boolean;
  content: SectionContent;
};

const fromRow = (r: SectionRow): BuilderSection => ({
  uid: r.id,
  id: r.id,
  type: r.type,
  title: r.title ?? "",
  is_visible: r.is_visible,
  content: r.content,
});

// "sections.2.content.items.0.title" -> message. Only the first message per field is kept.
function issuesToMap(issues: LandingIssue[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const i of issues) {
    const key = i.path.join(".");
    if (!(key in map)) map[key] = i.message;
  }
  return map;
}

type Props = {
  eventId: string;
  initialPage: PageSettings;
  initialBanner: string;
  initialSections: SectionRow[];
  fontClassName: string; // makes the font CSS variables available for the live sample
  previewHref: string;
};

export function LandingBuilder({ eventId, initialPage, initialBanner, initialSections, fontClassName, previewHref }: Props) {
  const [template, setTemplate] = useState<TemplateKey>(initialPage.template);
  const [theme, setTheme] = useState<Theme>(initialPage.theme);
  const [headline, setHeadline] = useState(initialPage.headline);
  const [subheading, setSubheading] = useState(initialPage.subheading);
  const [highlights, setHighlights] = useState<string[]>(initialPage.highlights);
  const [banner, setBanner] = useState(initialBanner);
  const [sections, setSections] = useState<BuilderSection[]>(() => initialSections.map(fromRow));

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  // Wrap every state change so "unsaved changes" and the success message stay accurate
  const edit = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setDirty(true);
    setSaved(false);
  };

  const usedTypes = new Set(sections.map((s) => s.type));
  const availableTypes = SECTION_TYPES.filter((t) => !usedTypes.has(t));

  function updateSection(index: number, patch: Partial<BuilderSection>) {
    edit(setSections)(sections.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }
  function moveSection(index: number, d: -1 | 1) {
    const j = index + d;
    if (j < 0 || j >= sections.length) return;
    const copy = [...sections];
    [copy[index], copy[j]] = [copy[j], copy[index]];
    setErrors({}); // indexes changed: old messages would point at the wrong section
    edit(setSections)(copy);
  }
  function removeSection(index: number) {
    setErrors({});
    edit(setSections)(sections.filter((_, i) => i !== index));
  }
  function addSection(type: SectionType) {
    edit(setSections)([
      ...sections,
      { uid: crypto.randomUUID(), type, title: "", is_visible: true, content: emptyContent(type) },
    ]);
  }

  function save() {
    const payload = {
      page: {
        template,
        headline,
        subheading,
        highlights: highlights.map((h) => h.trim()).filter(Boolean),
        theme,
      },
      banner_url: banner,
      sections: sections.map((s) => ({
        id: s.id,
        type: s.type,
        title: s.title,
        is_visible: s.is_visible,
        content: s.content,
      })),
    };

    setFormError(null);
    startTransition(async () => {
      const res = await saveLandingPage(eventId, payload);
      if (res.saved && res.sections) {
        setSections(res.sections.map(fromRow)); // picks up ids of new sections
        setHighlights(payload.page.highlights);
        setErrors({});
        setDirty(false);
        setSaved(true);
        return;
      }
      setErrors(issuesToMap(res.issues ?? []));
      setFormError(res.error ?? "Could not save the page.");
    });
  }

  return (
    <div className={`${fontClassName} space-y-6`}>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Template and appearance</CardTitle>
          <CardDescription>Choose a layout, colours and font. No code needed.</CardDescription>
        </CardHeader>
        <CardContent>
          <AppearanceEditor
            template={template}
            theme={theme}
            onTemplate={edit(setTemplate)}
            onTheme={(patch) => edit(setTheme)({ ...theme, ...patch })}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Page header</CardTitle>
          <CardDescription>The first thing visitors see.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ImageField eventId={eventId} label="Banner image" value={banner} onChange={edit(setBanner)} wide error={errors["banner_url"]} hint="Wide image, PNG, JPG or WebP up to 3 MB." />
          <FormField label="Headline" htmlFor="headline" error={errors["page.headline"]}>
            <Input id="headline" value={headline} onChange={(e) => edit(setHeadline)(e.target.value)} />
          </FormField>
          <FormField label="Subheading (optional)" htmlFor="subheading" error={errors["page.subheading"]}>
            <Input id="subheading" value={subheading} placeholder="One line that makes people want to attend" onChange={(e) => edit(setSubheading)(e.target.value)} />
          </FormField>

          <div className="space-y-2">
            <p className="text-sm font-medium leading-none">Highlights (optional)</p>
            {highlights.map((h, i) => (
              <div key={i} className="space-y-1">
                <div className="flex gap-2">
                  <Input aria-label={`Highlight ${i + 1}`} value={h} placeholder="Free lunch for every attendee" onChange={(e) => edit(setHighlights)(highlights.map((x, idx) => (idx === i ? e.target.value : x)))} />
                  <Button type="button" variant="outline" onClick={() => edit(setHighlights)(highlights.filter((_, idx) => idx !== i))}>
                    Remove
                  </Button>
                </div>
                {errors[`page.highlights.${i}`] && <p role="alert" className="text-xs font-medium text-destructive">{errors[`page.highlights.${i}`]}</p>}
              </div>
            ))}
            {errors["page.highlights"] && <p role="alert" className="text-xs font-medium text-destructive">{errors["page.highlights"]}</p>}
            <Button type="button" variant="outline" size="sm" disabled={highlights.length >= 8} onClick={() => edit(setHighlights)([...highlights, ""])}>
              + Add highlight
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Sections</CardTitle>
          <CardDescription>Add, remove and reorder the parts of your page. Hidden sections stay saved but visitors do not see them.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {errors["sections"] && <p role="alert" className="text-sm font-medium text-destructive">{errors["sections"]}</p>}
          {sections.length === 0 && <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">No sections yet. Add one below.</p>}

          {sections.map((s, i) => (
            <div key={s.uid} className="space-y-4 rounded-lg border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">{SECTION_LABELS[s.type]}</h3>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" className="h-4 w-4 rounded border-input" checked={s.is_visible} onChange={(e) => updateSection(i, { is_visible: e.target.checked })} />
                    Visible
                  </label>
                  <Button type="button" variant="outline" size="sm" disabled={i === 0} aria-label="Move section up" onClick={() => moveSection(i, -1)}>
                    ↑
                  </Button>
                  <Button type="button" variant="outline" size="sm" disabled={i === sections.length - 1} aria-label="Move section down" onClick={() => moveSection(i, 1)}>
                    ↓
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => removeSection(i)}>
                    Remove
                  </Button>
                </div>
              </div>

              <FormField label="Heading on the page (optional)" htmlFor={`title-${s.uid}`} error={errors[`sections.${i}.title`]} hint={`Leave empty to use "${SECTION_LABELS[s.type]}".`}>
                <Input id={`title-${s.uid}`} value={s.title} onChange={(e) => updateSection(i, { title: e.target.value })} />
              </FormField>

              <SectionEditor
                type={s.type}
                content={s.content}
                onChange={(content) => updateSection(i, { content })}
                eventId={eventId}
                basePath={`sections.${i}`}
                errors={errors}
              />
            </div>
          ))}

          {availableTypes.length > 0 && (
            <div className="space-y-2 border-t pt-4">
              <p className="text-sm font-medium">Add a section</p>
              <div className="flex flex-wrap gap-2">
                {availableTypes.map((t) => (
                  <Button key={t} type="button" size="sm" variant="outline" onClick={() => addSection(t)}>
                    + {SECTION_LABELS[t]}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur">
        <Button type="button" disabled={pending || !dirty} onClick={save}>
          {pending ? "Saving..." : "Save page"}
        </Button>
        <Button asChild variant="outline">
          <a href={previewHref} target="_blank" rel="noopener noreferrer">
            Preview
          </a>
        </Button>
        {dirty && !pending && <span className="text-sm text-muted-foreground">Unsaved changes. Preview shows the last saved version.</span>}
        {saved && <span role="status" className="text-sm text-emerald-700">Page saved.</span>}
        {formError && <span role="alert" className="text-sm font-medium text-destructive">{formError}</span>}
      </div>
    </div>
  );
}

