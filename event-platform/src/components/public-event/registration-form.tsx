"use client";

import { useState, useTransition } from "react";
import { registerForEvent } from "@/lib/actions/registration";
import type { PublicTicket } from "@/lib/queries/public-event";
import type { FormFieldRow } from "@/lib/validations/form";
import { validateAnswers } from "@/lib/validations/registration";

type FormAnswers = Record<string, string | string[]>;

const BORDER = "color-mix(in srgb, var(--ev-text) 22%, transparent)";
const ERROR_COLOR = "#ef4444"; // readable on both light and dark pages
const inputClass =
  "w-full rounded-lg border px-3.5 py-2.5 text-base outline-none transition-shadow focus:ring-2 focus:ring-[color:var(--ev-primary)] aria-[invalid=true]:border-[#ef4444]";
const inputStyle = { borderColor: BORDER, background: "var(--ev-bg)", color: "inherit" } as const;
const HALF_WIDTH = new Set(["email", "phone", "number", "date"]);

function FieldError({ id, text }: { id: string; text?: string }) {
  if (!text) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm font-medium" style={{ color: ERROR_COLOR }}>
      {text}
    </p>
  );
}

function StepTitle({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-3 text-lg font-semibold">
      <span
        className="flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold"
        style={{ background: "var(--ev-primary)", color: "var(--ev-on-primary)" }}
        aria-hidden
      >
        {n}
      </span>
      {children}
    </span>
  );
}

type Props = {
  slug: string;
  fields: FormFieldRow[];
  tickets: PublicTicket[];
  preview: boolean; // owner preview: the form is shown but cannot be submitted
  submitText?: string;
};

export function RegistrationForm({ slug, fields, tickets, preview, submitText = "Register" }: Props) {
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
    const firstBad = Object.keys(found).find((k) => found[k]);
    if (firstBad) {
      // Take the visitor straight to the first problem
      document.getElementById(firstBad === "ticket" ? "ticket-group" : `f-${firstBad}`)?.focus();
      return;
    }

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
    const choiceClass =
      "flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 has-[:checked]:border-[color:var(--ev-primary)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[color:var(--ev-primary)]";

    switch (f.type) {
      case "textarea":
        return <textarea {...common} rows={4} className={inputClass} style={inputStyle} value={text} onChange={(e) => setAnswer(f.field_key, e.target.value)} />;
      case "select":
        return (
          <select {...common} className={inputClass} style={inputStyle} value={text} onChange={(e) => setAnswer(f.field_key, e.target.value)}>
            <option value="">Select an option</option>
            {f.options.map((o) => (
              <option key={o} value={o} style={{ color: "#0f172a" }}>{o}</option>
            ))}
          </select>
        );
      case "radio":
        return (
          <div id={id} tabIndex={-1} className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-labelledby={`${id}-label`}>
            {f.options.map((o) => (
              <label key={o} className={choiceClass} style={{ borderColor: BORDER }}>
                <input type="radio" name={f.field_key} checked={text === o} onChange={() => setAnswer(f.field_key, o)} style={{ accentColor: "var(--ev-primary)" }} />
                {o}
              </label>
            ))}
          </div>
        );
      case "checkbox":
        return (
          <div id={id} tabIndex={-1} className="grid gap-2 sm:grid-cols-2" role="group" aria-labelledby={`${id}-label`}>
            {f.options.map((o) => (
              <label key={o} className={choiceClass} style={{ borderColor: BORDER }}>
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
    <form onSubmit={submit} noValidate className="space-y-8">
      {formError && (
        <p role="alert" className="rounded-lg border px-4 py-3 text-sm font-medium" style={{ borderColor: ERROR_COLOR, color: ERROR_COLOR }}>
          {formError}
        </p>
      )}

      <fieldset id="ticket-group" tabIndex={-1} className="space-y-4 outline-none">
        <legend><StepTitle n={1}>Pick your ticket</StepTitle></legend>
        <div className="space-y-3">
          {tickets.map((t) => {
            const soldOut = t.remaining <= 0;
            const selected = ticketId === t.id;
            const left = t.quantity > 0 ? Math.max(0, Math.min(1, t.remaining / t.quantity)) : 0;
            return (
              <label
                key={t.id}
                className={`flex gap-4 rounded-xl border p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[color:var(--ev-primary)] ${soldOut ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
                style={{
                  borderColor: selected ? "var(--ev-primary)" : BORDER,
                  background: selected ? "color-mix(in srgb, var(--ev-primary) 8%, transparent)" : "var(--ev-bg)",
                }}
              >
                <input
                  type="radio"
                  name="ticket"
                  className="sr-only"
                  disabled={soldOut}
                  checked={selected}
                  onChange={() => { setTicketId(t.id); setErrors((e) => ({ ...e, ticket: "" })); }}
                />
                <span
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2"
                  style={{ borderColor: selected ? "var(--ev-primary)" : BORDER }}
                  aria-hidden
                >
                  {selected && <span className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--ev-primary)" }} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-semibold">{t.name}</span>
                    <span className="text-sm font-medium" style={{ color: soldOut ? undefined : "var(--ev-primary)" }}>
                      {soldOut ? "Sold out" : `${t.remaining} left`}
                    </span>
                  </span>
                  {t.description && <span className="mt-1 block text-sm" style={{ opacity: 0.75 }}>{t.description}</span>}
                  {!soldOut && (
                    <span className="mt-3 block h-1.5 overflow-hidden rounded-full" style={{ background: BORDER }} aria-hidden>
                      <span className="block h-full rounded-full" style={{ width: `${left * 100}%`, background: "var(--ev-primary)" }} />
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
        <FieldError id="ticket-err" text={errors.ticket} />
      </fieldset>

      {fields.length > 0 && (
        <fieldset className="space-y-4">
          <legend className="flex w-full flex-wrap items-center justify-between gap-2">
            <StepTitle n={2}>Your details</StepTitle>
            <span className="text-sm" style={{ opacity: 0.65 }}>* required</span>
          </legend>
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.id} className={HALF_WIDTH.has(f.type) ? "" : "sm:col-span-2"}>
                <label id={`f-${f.field_key}-label`} htmlFor={`f-${f.field_key}`} className="mb-1.5 block text-sm font-medium">
                  {f.label}
                  {f.required && <span aria-hidden style={{ color: "var(--ev-primary)" }}> *</span>}
                </label>
                {renderInput(f)}
                <FieldError id={`f-${f.field_key}-err`} text={errors[f.field_key]} />
              </div>
            ))}
          </div>
        </fieldset>
      )}

      {/* Honeypot: invisible to people, tempting to bots */}
      <div aria-hidden style={{ position: "absolute", left: "-9999px", height: 0, overflow: "hidden" }}>
        <label>
          Leave this empty
          <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>

      <div className="space-y-3">
        <button
          type="submit"
          disabled={pending || preview}
          className="flex w-full items-center justify-center gap-2 rounded-lg px-6 py-3.5 text-base font-semibold shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          style={{ background: "var(--ev-primary)", color: "var(--ev-on-primary)", outlineColor: "var(--ev-primary)" }}
        >
          {pending && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
          {pending ? "Registering..." : submitText}
        </button>
        <p className="text-center text-sm" style={{ opacity: 0.65 }}>
          {preview
            ? "This is a preview. Registration works on the published page."
            : "You’ll get a confirmation email once you’re registered."}
        </p>
      </div>
    </form>
  );
}
