"use client";

import { FormField } from "@/components/form-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  CORE_FIELD_KEYS,
  FIELD_TYPES,
  FIELD_TYPE_LABELS,
  OPTION_TYPES,
  type FieldType,
} from "@/lib/validations/form";

// What the builder keeps for each field while editing (numbers are strings, as in inputs)
export type BuilderField = {
  uid: string; // React key: the database id for saved fields, a random id for new ones
  id?: string;
  field_key?: string;
  label: string;
  type: FieldType;
  required: boolean;
  optionsText: string; // one option per line
  minLength: string;
  maxLength: string;
  min: string;
  max: string;
};

type Props = {
  field: BuilderField;
  index: number;
  total: number;
  errors?: Record<string, string>;
  onChange: (patch: Partial<BuilderField>) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
};

const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none " +
  "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60";

export function FieldEditor({ field, index, total, errors = {}, onChange, onMove, onRemove }: Props) {
  const isCore = CORE_FIELD_KEYS.includes(field.field_key ?? "");
  const hasOptions = OPTION_TYPES.includes(field.type);
  const isText = field.type === "text" || field.type === "textarea";
  const isNumber = field.type === "number";
  const p = field.uid;

  return (
    <li className="space-y-4 rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-xs font-semibold">{index + 1}</span>
          {isCore && <Badge variant="secondary">Always collected</Badge>}
        </div>
        <div className="flex gap-1">
          <Button type="button" variant="outline" size="sm" disabled={index === 0} aria-label="Move field up" onClick={() => onMove(-1)}>
            ↑
          </Button>
          <Button type="button" variant="outline" size="sm" disabled={index === total - 1} aria-label="Move field down" onClick={() => onMove(1)}>
            ↓
          </Button>
          {!isCore && (
            <Button type="button" variant="outline" size="sm" onClick={onRemove}>
              Remove
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
        <FormField label="Label" htmlFor={`${p}-label`} error={errors.label}>
          <Input id={`${p}-label`} value={field.label} onChange={(e) => onChange({ label: e.target.value })} />
        </FormField>
        <FormField label="Type" htmlFor={`${p}-type`} error={errors.type}>
          <select id={`${p}-type`} className={selectClass} value={field.type} disabled={isCore} onChange={(e) => onChange({ type: e.target.value as FieldType })}>
            {FIELD_TYPES.map((t) => (
              <option key={t} value={t}>
                {FIELD_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-input"
          checked={isCore ? true : field.required}
          disabled={isCore}
          onChange={(e) => onChange({ required: e.target.checked })}
        />
        Required
      </label>

      {hasOptions && (
        <FormField label="Options (one per line)" htmlFor={`${p}-options`} error={errors.options}>
          <Textarea id={`${p}-options`} rows={4} value={field.optionsText} onChange={(e) => onChange({ optionsText: e.target.value })} placeholder={"Option 1\nOption 2"} />
        </FormField>
      )}

      {(isText || isNumber) && (
        <div className="space-y-1.5">
          <div className="grid max-w-md gap-3 sm:grid-cols-2">
            {isText ? (
              <>
                <FormField label="Min length (optional)" htmlFor={`${p}-minl`}>
                  <Input id={`${p}-minl`} type="number" min={0} value={field.minLength} onChange={(e) => onChange({ minLength: e.target.value })} />
                </FormField>
                <FormField label="Max length (optional)" htmlFor={`${p}-maxl`}>
                  <Input id={`${p}-maxl`} type="number" min={1} value={field.maxLength} onChange={(e) => onChange({ maxLength: e.target.value })} />
                </FormField>
              </>
            ) : (
              <>
                <FormField label="Min value (optional)" htmlFor={`${p}-min`}>
                  <Input id={`${p}-min`} type="number" value={field.min} onChange={(e) => onChange({ min: e.target.value })} />
                </FormField>
                <FormField label="Max value (optional)" htmlFor={`${p}-max`}>
                  <Input id={`${p}-max`} type="number" value={field.max} onChange={(e) => onChange({ max: e.target.value })} />
                </FormField>
              </>
            )}
          </div>
          {errors.validation && <p role="alert" className="text-xs font-medium text-destructive">{errors.validation}</p>}
        </div>
      )}
    </li>
  );
}
