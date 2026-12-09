"use client";

import { useEffect, useMemo, useState } from "react";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { slugify } from "@/lib/slug";
import {
  EVENT_CATEGORIES,
  validateImage,
  type EventValues,
  type FieldErrors,
} from "@/lib/validations/event";

type SectionProps = {
  values: EventValues;
  errors: FieldErrors;
  onChange: (field: keyof EventValues, value: string) => void;
};

// A native <select> keeps the app lean and works well on phones
const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none " +
  "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function BasicsSection({
  values,
  errors,
  onChange,
  showLinkPreview,
}: SectionProps & { showLinkPreview?: boolean }) {
  return (
    <>
      <FormField
        label="Event name"
        htmlFor="name"
        error={errors.name?.[0]}
        hint={showLinkPreview && values.name.trim() ? `Page link: /event/${slugify(values.name)}` : undefined}
      >
        <Input id="name" value={values.name} onChange={(e) => onChange("name", e.target.value)} placeholder="TechFest 2027" />
      </FormField>

      <FormField label="Category" htmlFor="category" error={errors.category?.[0]}>
        <select id="category" className={selectClass} value={values.category} onChange={(e) => onChange("category", e.target.value)}>
          <option value="">Select a category</option>
          {EVENT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Description (optional)" htmlFor="description" error={errors.description?.[0]} hint="A short summary. You can add full details on the landing page later.">
        <Textarea id="description" rows={5} value={values.description} onChange={(e) => onChange("description", e.target.value)} />
      </FormField>
    </>
  );
}

export function SlugField({ values, errors, onChange }: SectionProps) {
  return (
    <FormField
      label="Page link"
      htmlFor="slug"
      error={errors.slug?.[0]}
      hint="Lowercase letters, numbers and hyphens. It can only be changed while the event is a draft."
    >
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">/event/</span>
        <Input id="slug" value={values.slug} onChange={(e) => onChange("slug", e.target.value.toLowerCase())} />
      </div>
    </FormField>
  );
}

export function ScheduleSection({ values, errors, onChange }: SectionProps) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label="Date" htmlFor="event_date" error={errors.event_date?.[0]}>
          <Input id="event_date" type="date" value={values.event_date} onChange={(e) => onChange("event_date", e.target.value)} />
        </FormField>
        <FormField label="Start time" htmlFor="start_time" error={errors.start_time?.[0]}>
          <Input id="start_time" type="time" value={values.start_time} onChange={(e) => onChange("start_time", e.target.value)} />
        </FormField>
        <FormField label="End time" htmlFor="end_time" error={errors.end_time?.[0]}>
          <Input id="end_time" type="time" value={values.end_time} onChange={(e) => onChange("end_time", e.target.value)} />
        </FormField>
      </div>

      <div className="space-y-1.5">
        <p className="text-sm font-medium leading-none">Event type</p>
        <div className="flex gap-2">
          {(["offline", "online"] as const).map((m) => (
            <Button
              key={m}
              type="button"
              variant={values.mode === m ? "default" : "outline"}
              aria-pressed={values.mode === m}
              onClick={() => onChange("mode", m)}
            >
              {m === "offline" ? "Offline (in person)" : "Online"}
            </Button>
          ))}
        </div>
      </div>

      {values.mode === "offline" ? (
        <FormField label="Venue / location" htmlFor="venue" error={errors.venue?.[0]}>
          <Input id="venue" value={values.venue} onChange={(e) => onChange("venue", e.target.value)} placeholder="Main Auditorium, ABC College, Noida" />
        </FormField>
      ) : (
        <FormField label="Join link" htmlFor="online_link" error={errors.online_link?.[0]} hint="Meeting or streaming link, for example https://meet.google.com/...">
          <Input id="online_link" type="url" value={values.online_link} onChange={(e) => onChange("online_link", e.target.value)} />
        </FormField>
      )}
    </>
  );
}

export function OrganizerSection({ values, errors, onChange }: SectionProps) {
  return (
    <>
      <FormField label="Organizer name" htmlFor="organizer_name" error={errors.organizer_name?.[0]}>
        <Input id="organizer_name" value={values.organizer_name} onChange={(e) => onChange("organizer_name", e.target.value)} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Contact email" htmlFor="contact_email" error={errors.contact_email?.[0]}>
          <Input id="contact_email" type="email" value={values.contact_email} onChange={(e) => onChange("contact_email", e.target.value)} />
        </FormField>
        <FormField label="Contact phone" htmlFor="contact_phone" error={errors.contact_phone?.[0]}>
          <Input id="contact_phone" type="tel" value={values.contact_phone} onChange={(e) => onChange("contact_phone", e.target.value)} />
        </FormField>
      </div>
    </>
  );
}

type PickerProps = {
  id: string;
  label: string;
  file: File | null;
  existingUrl?: string | null;
  error?: string;
  hint: string;
  onChange: (file: File | null) => void;
};

function ImagePicker({ id, label, file, existingUrl, error, hint, onChange }: PickerProps) {
  const [localError, setLocalError] = useState<string | null>(null);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const shown = preview ?? existingUrl ?? null;

  return (
    <FormField label={label} htmlFor={id} error={error ?? localError ?? undefined} hint={hint}>
      <div className="space-y-2">
        {shown && (
          // Plain <img>: previews are blob: URLs or Supabase Storage URLs
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt={`${label} preview`} className="h-32 w-full max-w-sm rounded-md border object-cover" />
        )}
        <Input
          key={file ? "selected" : "empty"} // remount to clear the native file input when removed
          id={id}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            const problem = validateImage(f, label);
            setLocalError(problem);
            onChange(problem ? null : f);
          }}
        />
        {file && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="truncate">Selected: {file.name}</span>
            <Button type="button" variant="ghost" size="sm" onClick={() => { setLocalError(null); onChange(null); }}>
              Remove
            </Button>
          </div>
        )}
      </div>
    </FormField>
  );
}

type MediaProps = {
  errors: FieldErrors;
  banner: File | null;
  logo: File | null;
  existingBanner?: string | null;
  existingLogo?: string | null;
  onBanner: (file: File | null) => void;
  onLogo: (file: File | null) => void;
};

export function MediaSection({ errors, banner, logo, existingBanner, existingLogo, onBanner, onLogo }: MediaProps) {
  return (
    <>
      <ImagePicker id="banner" label="Event banner" file={banner} existingUrl={existingBanner} error={errors.banner?.[0]} hint="Wide image shown at the top of your page. PNG, JPG or WebP, up to 3 MB. Optional." onChange={onBanner} />
      <ImagePicker id="logo" label="Event logo" file={logo} existingUrl={existingLogo} error={errors.logo?.[0]} hint="Square works best. PNG, JPG or WebP, up to 3 MB. Optional." onChange={onLogo} />
    </>
  );
}
