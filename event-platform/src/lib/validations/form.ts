import { z } from "zod";

export const FIELD_TYPES = [
  "text",
  "textarea",
  "email",
  "phone",
  "number",
  "select",
  "radio",
  "checkbox",
  "date",
] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  text: "Short text",
  textarea: "Long text",
  email: "Email",
  phone: "Phone",
  number: "Number",
  select: "Dropdown",
  radio: "Radio buttons",
  checkbox: "Checkboxes",
  date: "Date",
};

export const OPTION_TYPES: readonly FieldType[] = ["select", "radio", "checkbox"];

// Full name and email are always collected: registrations.name / registrations.email are
// required columns, and the email is used for the confirmation message and duplicate check.
export const CORE_FIELD_KEYS: readonly string[] = ["full_name", "email"];

export type FieldValidation = { minLength?: number; maxLength?: number; min?: number; max?: number };

export type FormFieldRow = {
  id: string;
  field_key: string;
  label: string;
  type: FieldType;
  required: boolean;
  options: string[];
  validation: FieldValidation;
  position: number;
};

export type FormIssue = { index: number; prop: string; message: string };
export type FormActionState = {
  saved?: boolean;
  error?: string;
  issues?: FormIssue[];
  fields?: FormFieldRow[];
};

const validationSchema = z.object({
  minLength: z.number().int().min(0, "Minimum length cannot be negative").max(5000, "Too large").optional(),
  maxLength: z.number().int().min(1, "Maximum length must be at least 1").max(5000, "Too large").optional(),
  min: z.number().optional(),
  max: z.number().optional(),
});

export const formFieldSchema = z
  .object({
    id: z.string().uuid().optional(), // missing for fields that are not saved yet
    label: z.string().trim().min(1, "Label is required").max(100, "Label is too long"),
    type: z.enum(FIELD_TYPES),
    required: z.boolean(),
    options: z.array(z.string().trim().min(1).max(100, "An option is too long")).max(30, "Too many options"),
    validation: validationSchema,
  })
  .refine(
    (f) => !OPTION_TYPES.includes(f.type) || f.options.length >= (f.type === "checkbox" ? 1 : 2),
    { message: "Add the choices, one per line (at least 2 for dropdown and radio, 1 for checkboxes)", path: ["options"] }
  )
  .refine(
    (f) => new Set(f.options.map((o) => o.toLowerCase())).size === f.options.length,
    { message: "Each option must be different", path: ["options"] }
  )
  .refine(
    (f) =>
      f.validation.minLength === undefined ||
      f.validation.maxLength === undefined ||
      f.validation.minLength <= f.validation.maxLength,
    { message: "Minimum length cannot be greater than maximum length", path: ["validation"] }
  )
  .refine(
    (f) => f.validation.min === undefined || f.validation.max === undefined || f.validation.min <= f.validation.max,
    { message: "Minimum value cannot be greater than maximum value", path: ["validation"] }
  );

export const formFieldsSchema = z
  .array(formFieldSchema)
  .min(2, "A form needs at least two fields")
  .max(30, "A form can have at most 30 fields")
  .refine(
    (fields) => new Set(fields.map((f) => f.label.trim().toLowerCase())).size === fields.length,
    "Each field needs a different label"
  );
