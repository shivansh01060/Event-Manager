"use client";

import { FormField } from "@/components/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ImageField } from "@/components/landing-builder/image-field";
import { RepeatableList } from "@/components/landing-builder/repeatable-list";
import type {
  AboutContent,
  ContactContent,
  FaqsContent,
  ScheduleContent,
  SectionContent,
  SectionType,
  SpeakersContent,
  SponsorsContent,
  VenueContent,
} from "@/lib/validations/landing";

type Props = {
  type: SectionType;
  content: SectionContent;
  onChange: (content: SectionContent) => void;
  eventId: string;
  basePath: string; // e.g. "sections.2": used to find this section's validation errors
  errors: Record<string, string>;
};

export function SectionEditor({ type, content, onChange, eventId, basePath, errors }: Props) {
  // Error for a field inside this section's content, e.g. err("items", 0, "title")
  const err = (...parts: (string | number)[]) => errors[[basePath, "content", ...parts].join(".")];

  switch (type) {
    case "about": {
      const c = content as AboutContent;
      return (
        <FormField label="Text" htmlFor={`${basePath}-body`} error={err("body")} hint="Line breaks are kept on the page.">
          <Textarea id={`${basePath}-body`} rows={8} value={c.body} onChange={(e) => onChange({ body: e.target.value })} />
        </FormField>
      );
    }

    case "schedule": {
      const c = content as ScheduleContent;
      return (
        <RepeatableList
          items={c.items}
          onChange={(items) => onChange({ items })}
          newItem={() => ({ time: "", title: "", description: "" })}
          max={30}
          itemLabel="Session"
          render={(item, i, update) => (
            <>
              <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
                <FormField label="Time" htmlFor={`${basePath}-t${i}`} error={err("items", i, "time")}>
                  <Input id={`${basePath}-t${i}`} value={item.time} placeholder="10:00 AM" onChange={(e) => update({ time: e.target.value })} />
                </FormField>
                <FormField label="Title" htmlFor={`${basePath}-ti${i}`} error={err("items", i, "title")}>
                  <Input id={`${basePath}-ti${i}`} value={item.title} onChange={(e) => update({ title: e.target.value })} />
                </FormField>
              </div>
              <FormField label="Description (optional)" htmlFor={`${basePath}-d${i}`} error={err("items", i, "description")}>
                <Textarea id={`${basePath}-d${i}`} rows={2} value={item.description} onChange={(e) => update({ description: e.target.value })} />
              </FormField>
            </>
          )}
        />
      );
    }

    case "speakers": {
      const c = content as SpeakersContent;
      return (
        <RepeatableList
          items={c.items}
          onChange={(items) => onChange({ items })}
          newItem={() => ({ name: "", role: "", bio: "", photo_url: "" })}
          max={20}
          itemLabel="Speaker"
          render={(item, i, update) => (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Name" htmlFor={`${basePath}-n${i}`} error={err("items", i, "name")}>
                  <Input id={`${basePath}-n${i}`} value={item.name} onChange={(e) => update({ name: e.target.value })} />
                </FormField>
                <FormField label="Role (optional)" htmlFor={`${basePath}-r${i}`} error={err("items", i, "role")}>
                  <Input id={`${basePath}-r${i}`} value={item.role} placeholder="CTO, Acme Inc." onChange={(e) => update({ role: e.target.value })} />
                </FormField>
              </div>
              <FormField label="Short bio (optional)" htmlFor={`${basePath}-b${i}`} error={err("items", i, "bio")}>
                <Textarea id={`${basePath}-b${i}`} rows={2} value={item.bio} onChange={(e) => update({ bio: e.target.value })} />
              </FormField>
              <ImageField eventId={eventId} label="Photo (optional)" value={item.photo_url} onChange={(url) => update({ photo_url: url })} error={err("items", i, "photo_url")} />
            </>
          )}
        />
      );
    }

    case "sponsors": {
      const c = content as SponsorsContent;
      return (
        <RepeatableList
          items={c.items}
          onChange={(items) => onChange({ items })}
          newItem={() => ({ name: "", website: "", logo_url: "" })}
          max={30}
          itemLabel="Sponsor"
          render={(item, i, update) => (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Name" htmlFor={`${basePath}-n${i}`} error={err("items", i, "name")}>
                  <Input id={`${basePath}-n${i}`} value={item.name} onChange={(e) => update({ name: e.target.value })} />
                </FormField>
                <FormField label="Website (optional)" htmlFor={`${basePath}-w${i}`} error={err("items", i, "website")}>
                  <Input id={`${basePath}-w${i}`} type="url" value={item.website} placeholder="https://" onChange={(e) => update({ website: e.target.value })} />
                </FormField>
              </div>
              <ImageField eventId={eventId} label="Logo (optional)" value={item.logo_url} onChange={(url) => update({ logo_url: url })} error={err("items", i, "logo_url")} />
            </>
          )}
        />
      );
    }

    case "venue": {
      const c = content as VenueContent;
      return (
        <div className="space-y-3">
          <FormField label="Details" htmlFor={`${basePath}-det`} error={err("details")} hint="Address, landmarks, parking, how to reach.">
            <Textarea id={`${basePath}-det`} rows={4} value={c.details} onChange={(e) => onChange({ ...c, details: e.target.value })} />
          </FormField>
          <FormField label="Map link (optional)" htmlFor={`${basePath}-map`} error={err("map_url")}>
            <Input id={`${basePath}-map`} type="url" value={c.map_url} placeholder="https://maps.google.com/..." onChange={(e) => onChange({ ...c, map_url: e.target.value })} />
          </FormField>
        </div>
      );
    }

    case "faqs": {
      const c = content as FaqsContent;
      return (
        <RepeatableList
          items={c.items}
          onChange={(items) => onChange({ items })}
          newItem={() => ({ question: "", answer: "" })}
          max={30}
          itemLabel="Question"
          render={(item, i, update) => (
            <>
              <FormField label="Question" htmlFor={`${basePath}-q${i}`} error={err("items", i, "question")}>
                <Input id={`${basePath}-q${i}`} value={item.question} onChange={(e) => update({ question: e.target.value })} />
              </FormField>
              <FormField label="Answer" htmlFor={`${basePath}-a${i}`} error={err("items", i, "answer")}>
                <Textarea id={`${basePath}-a${i}`} rows={3} value={item.answer} onChange={(e) => update({ answer: e.target.value })} />
              </FormField>
            </>
          )}
        />
      );
    }

    case "contact": {
      const c = content as ContactContent;
      return (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Email" htmlFor={`${basePath}-em`} error={err("email")}>
              <Input id={`${basePath}-em`} type="email" value={c.email} onChange={(e) => onChange({ ...c, email: e.target.value })} />
            </FormField>
            <FormField label="Phone" htmlFor={`${basePath}-ph`} error={err("phone")}>
              <Input id={`${basePath}-ph`} type="tel" value={c.phone} onChange={(e) => onChange({ ...c, phone: e.target.value })} />
            </FormField>
          </div>
          <FormField label="Note (optional)" htmlFor={`${basePath}-nt`} error={err("note")}>
            <Textarea id={`${basePath}-nt`} rows={2} value={c.note} onChange={(e) => onChange({ ...c, note: e.target.value })} />
          </FormField>
        </div>
      );
    }
  }
}
