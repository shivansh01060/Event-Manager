"use client";

import { useState, useTransition } from "react";
import { saveFormFields } from "@/lib/actions/form-fields";
import { FIELD_PRESETS, type FieldPreset } from "@/lib/form-presets";
import { formFieldsSchema, type FormFieldRow, type FormIssue } from "@/lib/validations/form";
import { Button } from "@/components/ui/button";
import { FieldEditor, type BuilderField } from "@/components/form-builder/field-editor";

type IssueMap = Record<number, Record<string, string>>;

const str = (n: number | undefined) => (n === undefined ? "" : String(n));
const num = (s: string) => {
  const t = s.trim();
  if (!t) return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
};

function fromRow(r: FormFieldRow): BuilderField {
  return {
    uid: r.id,
    id: r.id,
    field_key: r.field_key,
    label: r.label,
    type: r.type,
    required: r.required,
    optionsText: r.options.join("\n"),
    minLength: str(r.validation.minLength),
    maxLength: str(r.validation.maxLength),
    min: str(r.validation.min),
    max: str(r.validation.max),
  };
}

function fromPreset(p: FieldPreset): BuilderField {
  return {
    uid: crypto.randomUUID(),
    label: p.label,
    type: p.type,
    required: false,
    optionsText: (p.options ?? []).join("\n"),
    minLength: str(p.validation?.minLength),
    maxLength: str(p.validation?.maxLength),
    min: str(p.validation?.min),
    max: str(p.validation?.max),
  };
}

// Only send the validation rules that apply to the field's type
function toPayload(f: BuilderField) {
  const text = f.type === "text" || f.type === "textarea";
  return {
    id: f.id,
    label: f.label,
    type: f.type,
    required: f.required,
    options: f.optionsText.split("\n").map((o) => o.trim()).filter(Boolean),
    validation: {
      minLength: text ? num(f.minLength) : undefined,
      maxLength: text ? num(f.maxLength) : undefined,
      min: f.type === "number" ? num(f.min) : undefined,
      max: f.type === "number" ? num(f.max) : undefined,
    },
  };
}

function toIssueMap(issues: FormIssue[]): IssueMap {
  const map: IssueMap = {};
  for (const i of issues) {
    if (i.index < 0) continue;
    (map[i.index] ??= {})[i.prop] = i.message;
  }
  return map;
}

export function FormBuilder({ eventId, initialFields }: { eventId: string; initialFields: FormFieldRow[] }) {
  const [fields, setFields] = useState<BuilderField[]>(() => initialFields.map(fromRow));
  const [issues, setIssues] = useState<IssueMap>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const touch = () => {
    setDirty(true);
    setSaved(false);
  };

  function update(index: number, patch: Partial<BuilderField>) {
    setFields((list) => list.map((f, i) => (i === index ? { ...f, ...patch } : f)));
    setIssues((m) => (m[index] ? { ...m, [index]: {} } : m));
    touch();
  }

  function move(index: number, direction: -1 | 1) {
    setFields((list) => {
      const target = index + direction;
      if (target < 0 || target >= list.length) return list;
      const copy = [...list];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
    setIssues({}); // indexes changed, old messages would point at the wrong field
    touch();
  }

  function remove(index: number) {
    setFields((list) => list.filter((_, i) => i !== index));
    setIssues({});
    touch();
  }

  function add(field: BuilderField) {
    setFields((list) => [...list, field]);
    touch();
  }

  const customField = (): BuilderField => ({
    uid: crypto.randomUUID(),
    label: "",
    type: "text",
    required: false,
    optionsText: "",
    minLength: "",
    maxLength: "",
    min: "",
    max: "",
  });

  function save() {
    const payload = fields.map(toPayload);
    const check = formFieldsSchema.safeParse(payload);
    if (!check.success) {
      const list: FormIssue[] = check.error.issues.map((i) => ({
        index: typeof i.path[0] === "number" ? i.path[0] : -1,
        prop: String(i.path[1] ?? "form"),
        message: i.message,
      }));
      setIssues(toIssueMap(list));
      setFormError(list.find((i) => i.index < 0)?.message ?? "Please fix the highlighted fields.");
      return;
    }
    setIssues({});
    setFormError(null);

    startTransition(async () => {
      const res = await saveFormFields(eventId, payload);
      if (res.saved && res.fields) {
        setFields(res.fields.map(fromRow)); // picks up ids of the new fields
        setDirty(false);
        setSaved(true);
        return;
      }
      setIssues(toIssueMap(res.issues ?? []));
      setFormError(res.error ?? "Could not save the form.");
    });
  }

  const labelsInUse = new Set(fields.map((f) => f.label.trim().toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="space-y-2 rounded-lg border bg-card p-4">
        <p className="text-sm font-medium">Quick add</p>
        <div className="flex flex-wrap gap-2">
          {FIELD_PRESETS.map((p) => (
            <Button key={p.label} type="button" size="sm" variant="outline" disabled={labelsInUse.has(p.label.toLowerCase())} onClick={() => add(fromPreset(p))}>
              + {p.label}
            </Button>
          ))}
          <Button type="button" size="sm" onClick={() => add(customField())}>
            + Custom field
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Full name and Email are always collected: they are needed for the confirmation email, search and duplicate protection.
        </p>
      </div>

      <ul className="space-y-3">
        {fields.map((f, i) => (
          <FieldEditor
            key={f.uid}
            field={f}
            index={i}
            total={fields.length}
            errors={issues[i]}
            onChange={(patch) => update(i, patch)}
            onMove={(d) => move(i, d)}
            onRemove={() => remove(i)}
          />
        ))}
      </ul>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur">
        <Button type="button" disabled={pending || !dirty} onClick={save}>
          {pending ? "Saving..." : "Save form"}
        </Button>
        {dirty && !pending && <span className="text-sm text-muted-foreground">Unsaved changes</span>}
        {saved && <span role="status" className="text-sm text-emerald-700">Form saved.</span>}
        {formError && <span role="alert" className="text-sm font-medium text-destructive">{formError}</span>}
      </div>
    </div>
  );
}
