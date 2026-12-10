import type { FormFieldRow } from "@/lib/validations/form";

// A visitor's answers, keyed by field_key. Checkbox fields hold a list, numbers are real numbers.
export type AnswerValue = string | number | string[];
export type Answers = Record<string, AnswerValue>;

// fieldErrors is keyed by field_key (plus "ticket" for the ticket category)
export type RegistrationActionState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NUMBER = /^-?\d+(\.\d+)?$/;
const PHONE = /^\+?[0-9\s-]+$/;

function isRealDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s; // rejects 2026-02-31
}

// Checks answers against the form the organizer built. The form is only known at runtime, so this is
// a plain function instead of a fixed Zod schema. The SAME function runs in the browser (instant
// feedback) and on the server (the real check). Only fields that exist in the form are kept, so a
// tampered request cannot store extra data.
export function validateAnswers(fields: FormFieldRow[], raw: Record<string, unknown>) {
  const data: Answers = {};
  const errors: Record<string, string> = {};

  for (const f of fields) {
    const key = f.field_key;
    const value = raw[key];
    const required = `${f.label} is required`;

    if (f.type === "checkbox") {
      const picked = Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
      if (picked.some((v) => !f.options.includes(v))) errors[key] = "Choose only from the listed options";
      else if (picked.length === 0) {
        if (f.required) errors[key] = required;
      } else data[key] = picked;
      continue;
    }

    const text = typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "";
    if (text === "") {
      if (f.required) errors[key] = required;
      continue; // optional and empty: not stored
    }

    switch (f.type) {
      case "text":
      case "textarea": {
        const hardMax = f.type === "textarea" ? 2000 : 300;
        const max = Math.min(f.validation.maxLength ?? hardMax, hardMax);
        const min = f.validation.minLength;
        if (min !== undefined && text.length < min) errors[key] = `${f.label} must be at least ${min} characters`;
        else if (text.length > max) errors[key] = `${f.label} must be at most ${max} characters`;
        else data[key] = text;
        break;
      }
      case "email":
        if (text.length > 254 || !EMAIL.test(text)) errors[key] = "Enter a valid email address";
        else data[key] = text;
        break;
      case "phone": {
        const digits = text.replace(/\D/g, "").length;
        if (!PHONE.test(text) || digits < 7 || digits > 15) errors[key] = "Enter a valid phone number (7 to 15 digits)";
        else data[key] = text;
        break;
      }
      case "number": {
        const n = Number(text);
        const { min, max } = f.validation;
        if (!NUMBER.test(text) || !Number.isFinite(n)) errors[key] = `${f.label} must be a number`;
        else if (min !== undefined && n < min) errors[key] = `${f.label} must be at least ${min}`;
        else if (max !== undefined && n > max) errors[key] = `${f.label} must be at most ${max}`;
        else data[key] = n;
        break;
      }
      case "select":
      case "radio":
        if (!f.options.includes(text)) errors[key] = "Choose one of the listed options";
        else data[key] = text;
        break;
      case "date":
        if (!isRealDate(text)) errors[key] = "Enter a valid date";
        else data[key] = text;
        break;
      default:
        break; // file fields are not offered by the builder
    }
  }

  return { data, errors };
}
