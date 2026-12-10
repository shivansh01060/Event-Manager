"use client";

import { useState, useTransition } from "react";
import { registerForEvent } from "@/lib/actions/registration";
import type { PublicTicket } from "@/lib/queries/public-event";
import type { FormFieldRow } from "@/lib/validations/form";
import { validateAnswers } from "@/lib/validations/registration";

type FormAnswers = Record<string, string | string[]>;

const BORDER = "color-mix(in srgb, var(--ev-text) 30%, transparent)";
const inputClass =
  "w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[color:var(--ev-primary)]";
const inputStyle = { borderColor: BORDER, background: "transparent", color: "inherit" } as const;
const ERROR_COLOR = "#ef4444"; // readable on both light and dark pages

function FieldError({ id, text }: { id: string; text?: string }) {
  if (!text) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-xs font-medium" style={{ color: ERROR_COLOR }}>
      {text}
    </p>
  );
}

type Props = {
  slug: string;
  fields: FormFieldRow[];
  tickets: PublicTicket[];
  preview: boolean; // owner preview: the form is shown but cannot be submitted
};

export function RegistrationForm({ slug, fields, tickets, preview }: Props) {
  const available = tickets.filter((t) => t.remaining > 0);
  const [ticketId, setTicketId] = useState(available.length === 1 ? available[0].id : "");
  const [answers, setAnswers] = useState<FormAnswers>({});
  const [website, setWebsite] = useState(""); // honeypot, hidden from people
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function setAnswer(key: string, value: string | string[]) {
    setAnswers((a) => ({ ...a, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: "" } : e));
  }

  function toggleOption(key: string, option: string) {
    const current = (answers[key] as string[] | undefined) ?? [];
    setAnswer(key, current.includes(option) ? current.filter((o) => o !== option) : [...current, option]);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (preview) return;
    setFormError(null);

    // Same validation function the server uses
    const { errors: found } = validateAnswers(fields, answers);
    if (!ticketId) found.ticket = "Choose a ticket category.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    startTransition(async () => {
      const res = await registerForEvent(slug, { ticketId, answers, website });
      // A successful registration redirects to the confirmation page, so we only get here on errors
      if (!res) return;
      setErrors(res.fieldErrors ?? {});
      setFormError(res.error ?? null);
    });
  }

  function renderInput(f: FormFieldRow) {
    const id = `f-${f.field_key}`;
    const value = answers[f.field_key];
    const text = typeof value === "string" ? value : "";
    const common = {
      id,
      "aria-invalid": !!errors[f.field_key],
      "aria-describedby": errors[f.field_key] ? `${id}-err` : undefined,
    };

    switch (f.type) {
      case "textarea":
        return <textarea {...common} rows={4} className={inputClass} style={inputStyle} value={text} onChange={(e) => setAnswer(f.field_key, e.target.value)} />;
      case "select":
        return (
          <select {...common} className={inputClass} style={inputStyle} value={text} onChange={(e) => setAnswer(f.field_key, e.target.value)}>
            <option value="">Select...</option>
            {f.options.map((o) => (
              <option key={o} value={o} style={{ color: "#0f172a" }}>
                {o}
              </option>
            ))}
          </select>
        );
      case "radio":
        return (
          <div className="space-y-2" role="radiogroup" aria-labelledby={`${id}-label`}>
            {f.options.map((o) => (
              <label key={o} className="flex items-center gap-2 text-sm">
                <input type="radio" name={f.field_key} checked={text === o} onChange={() => setAnswer(f.field_key, o)} style={{ accentColor: "var(--ev-primary)" }} />
                {o}
              </label>
            ))}
          </div>
        );
      case "checkbox":
        return (
          <div className="space-y-2">
            {f.options.map((o) => (
              <label key={o} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={Array.isArray(value) && value.includes(o)} onChange={() => toggleOption(f.field_key, o)} style={{ accentColor: "var(--ev-primary)" }} />
                {o}
              </label>
            ))}
          </div>
        );
      default: {
        const type =
          f.type === "email" ? "email" : f.type === "phone" ? "tel" : f.type === "number" ? "number" : f.type === "date" ? "date" : "text";
        return (
          <input
            {...common}
            type={type}
            inputMode={f.type === "number" ? "decimal" : undefined}
            min={f.type === "number" ? f.validation.min : undefined}
            max={f.type === "number" ? f.validation.max : undefined}
            autoComplete={f.field_key === "full_name" ? "name" : f.type === "email" ? "email" : f.type === "phone" ? "tel" : "off"}
            className={inputClass}
            style={inputStyle}
            value={text}
            onChange={(e) => setAnswer(f.field_key, e.target.value)}
          />
        );
      }
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      {formError && (
        <p role="alert" className="rounded-md border px-4 py-3 text-sm font-medium" style={{ borderColor: ERROR_COLOR, color: ERROR_COLOR }}>
          {formError}
        </p>
      )}

      <fieldset className="space-y-3">
        <legend className="mb-1 text-sm font-semibold">Choose your ticket</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {tickets.map((t) => {
            const soldOut = t.remaining <= 0;
            const selected = ticketId === t.id;
            return (
              <label
                key={t.id}
                className={`block rounded-lg border p-4 ${soldOut ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
                style={{ borderColor: selected ? "var(--ev-primary)" : BORDER, boxShadow: selected ? "0 0 0 2px var(--ev-primary)" : undefined }}
              >
                <input type="radio" name="ticket" className="sr-only" disabled={soldOut} checked={selected} onChange={() => { setTicketId(t.id); setErrors((e) => ({ ...e, ticket: "" })); }} />
                <span className="block font-semibold">{t.name}</span>
                {t.description && <span className="mt-1 block text-sm" style={{ opacity: 0.75 }}>{t.description}</span>}
                <span className="mt-2 block text-sm font-medium" style={{ color: soldOut ? undefined : "var(--ev-primary)" }}>
                  {soldOut ? "Sold out" : `${t.remaining} of ${t.quantity} seats left`}
                </span>
              </label>
            );
          })}
        </div>
        <FieldError id="ticket-err" text={errors.ticket} />
      </fieldset>

      <div className="space-y-4">
        {fields.map((f) => (
          <div key={f.id}>
            <label id={`f-${f.field_key}-label`} htmlFor={`f-${f.field_key}`} className="mb-1.5 block text-sm font-medium">
              {f.label}
              {f.required && <span aria-hidden> *</span>}
            </label>
            {renderInput(f)}
            <FieldError id={`f-${f.field_key}-err`} text={errors[f.field_key]} />
          </div>
        ))}
      </div>

      {/* Honeypot: invisible to people, tempting to bots */}
      <div aria-hidden style={{ position: "absolute", left: "-9999px", height: 0, overflow: "hidden" }}>
        <label>
          Leave this empty
          <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>

      <button
        type="submit"
        disabled={pending || preview}
        className="w-full rounded-md px-6 py-3 font-semibold shadow-sm hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        style={{ background: "var(--ev-primary)", color: "var(--ev-on-primary)" }}
      >
        {pending ? "Registering..." : "Register"}
      </button>
      {preview && <p className="text-sm" style={{ opacity: 0.75 }}>This is a preview. Registration works on the published page.</p>}
    </form>
  );
}
