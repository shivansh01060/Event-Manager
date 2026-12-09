"use client";

import { useState, useTransition } from "react";
import type { z } from "zod";
import { createEvent, updateEvent } from "@/lib/actions/events";
import type { EventDetails } from "@/lib/queries/events";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StepIndicator } from "@/components/events/step-indicator";
import {
  BasicsSection,
  MediaSection,
  OrganizerSection,
  ScheduleSection,
  SlugField,
} from "@/components/events/event-form-sections";
import {
  EMPTY_EVENT_VALUES,
  basicsSchema,
  organizerSchema,
  scheduleSchema,
  slugSchema,
  validateImage,
  type EventValues,
  type FieldErrors,
} from "@/lib/validations/event";

// Which form fields belong to which step (used to jump back to the step that has an error)
const STEPS = [
  { title: "Basics", fields: ["name", "category", "description"] },
  { title: "Date & place", fields: ["event_date", "start_time", "end_time", "mode", "venue", "online_link"] },
  { title: "Organizer", fields: ["organizer_name", "contact_email", "contact_phone"] },
  { title: "Media", fields: ["banner", "logo"] },
];

type Props = { mode: "create" } | { mode: "edit"; event: EventDetails };

function valuesFromEvent(e: EventDetails): EventValues {
  return {
    name: e.name,
    category: e.category ?? "",
    description: e.description ?? "",
    event_date: e.event_date ?? "",
    start_time: (e.start_time ?? "").slice(0, 5), // "18:30:00" -> "18:30" for <input type="time">
    end_time: (e.end_time ?? "").slice(0, 5),
    mode: e.mode,
    venue: e.venue ?? "",
    online_link: e.online_link ?? "",
    organizer_name: e.organizer_name ?? "",
    contact_email: e.contact_email ?? "",
    contact_phone: e.contact_phone ?? "",
    slug: e.slug,
  };
}

function check(schema: z.ZodType, input: unknown): FieldErrors {
  const result = schema.safeParse(input);
  return result.success ? {} : { ...result.error.flatten().fieldErrors };
}

export function EventForm(props: Props) {
  const isEdit = props.mode === "edit";
  const event = props.mode === "edit" ? props.event : null;
  const editableSlug = !!event && event.status === "draft";

  const [values, setValues] = useState<EventValues>(event ? valuesFromEvent(event) : EMPTY_EVENT_VALUES);
  const [banner, setBanner] = useState<File | null>(null);
  const [logo, setLogo] = useState<File | null>(null);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const isLastStep = step === STEPS.length - 1;

  function onChange(field: keyof EventValues, value: string) {
    setValues((v) => ({ ...v, [field]: value }) as EventValues);
    setErrors((e) => (e[field] ? { ...e, [field]: undefined } : e));
    setSaved(false);
  }

  function validateStep(i: number): FieldErrors {
    if (i === 0) return check(basicsSchema, values);
    if (i === 1) return check(scheduleSchema, values);
    if (i === 2) return check(organizerSchema, values);
    const errs: FieldErrors = {};
    const b = validateImage(banner, "Banner");
    const l = validateImage(logo, "Logo");
    if (b) errs.banner = [b];
    if (l) errs.logo = [l];
    return errs;
  }

  const firstStepWithError = (errs: FieldErrors) =>
    Math.max(STEPS.findIndex((s) => s.fields.some((f) => errs[f]?.length)), 0);

  function goNext() {
    const errs = validateStep(step);
    setErrors(errs);
    if (Object.keys(errs).length === 0) setStep(step + 1);
  }

  function submit() {
    // Re-check every step: the user may have changed an earlier step after passing it
    const all: FieldErrors = {};
    STEPS.forEach((_, i) => Object.assign(all, validateStep(i)));
    if (editableSlug) {
      const r = slugSchema.safeParse(values.slug);
      if (!r.success) all.slug = [r.error.issues[0].message];
    }
    setSaved(false);
    setFormError(null);
    if (Object.keys(all).length > 0) {
      setErrors(all);
      if (!isEdit) setStep(firstStepWithError(all));
      return;
    }
    setErrors({});

    const fd = new FormData();
    Object.entries(values).forEach(([key, value]) => fd.append(key, value));
    if (banner) fd.append("banner", banner);
    if (logo) fd.append("logo", logo);

    startTransition(async () => {
      const res = event ? await updateEvent(event.id, fd) : await createEvent(fd);
      if (!res) return; // a successful create redirects away
      setErrors(res.fieldErrors ?? {});
      setFormError(res.error ?? null);
      setSaved(!!res.saved);
      if (!isEdit && res.fieldErrors) setStep(firstStepWithError(res.fieldErrors));
    });
  }

  function onFormSubmit(e: React.FormEvent) {
    e.preventDefault(); // Enter key moves to the next step instead of reloading the page
    if (isEdit || isLastStep) submit();
    else goNext();
  }

  // Create mode shows one step at a time; edit mode shows every section on one page
  const section = (i: number, content: React.ReactNode) =>
    (isEdit || step === i) && (
      <section key={i} className="space-y-4">
        {isEdit && <h3 className="border-b pb-2 text-base font-semibold">{STEPS[i].title}</h3>}
        {content}
      </section>
    );

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={onFormSubmit} noValidate className="space-y-6">
          {!isEdit && <StepIndicator steps={STEPS.map((s) => s.title)} current={step} />}

          {formError && (
            <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              {formError}
            </div>
          )}
          {saved && (
            <div role="status" className="rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800">
              Changes saved.
            </div>
          )}

          {section(
            0,
            <>
              <BasicsSection values={values} errors={errors} onChange={onChange} showLinkPreview={!isEdit} />
              {editableSlug && <SlugField values={values} errors={errors} onChange={onChange} />}
            </>
          )}
          {section(1, <ScheduleSection values={values} errors={errors} onChange={onChange} />)}
          {section(2, <OrganizerSection values={values} errors={errors} onChange={onChange} />)}
          {section(
            3,
            <MediaSection
              errors={errors}
              banner={banner}
              logo={logo}
              existingBanner={event?.banner_url}
              existingLogo={event?.logo_url}
              onBanner={setBanner}
              onLogo={setLogo}
            />
          )}

          <div className="flex items-center justify-between gap-3 border-t pt-4">
            {isEdit ? (
              <span />
            ) : (
              <Button type="button" variant="outline" disabled={step === 0 || pending} onClick={() => setStep(step - 1)}>
                Back
              </Button>
            )}
            <Button type="submit" disabled={pending}>
              {isEdit
                ? pending ? "Saving..." : "Save changes"
                : isLastStep
                  ? pending ? "Creating event..." : "Create event"
                  : "Next"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
