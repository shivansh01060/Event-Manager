import {
  SECTION_LABELS,
  type AboutContent,
  type ContactContent,
  type FaqsContent,
  type ScheduleContent,
  type SectionRow,
  type SpeakersContent,
  type SponsorsContent,
  type VenueContent,
} from "@/lib/validations/landing";
import type { EventDetails } from "@/lib/queries/events";
import { Reveal } from "@/components/public-event/reveal";

// Only http(s) links are ever rendered, even if old data contains something else
const safeUrl = (u: string) => (/^https?:\/\/\S+$/i.test(u) ? u : null);
const BORDER = "color-mix(in srgb, var(--ev-text) 18%, transparent)";
const MUTED = { opacity: 0.75 } as const;
const linkProps = { target: "_blank", rel: "noopener noreferrer nofollow" } as const;

// Sections with nothing to show are skipped instead of rendering an empty heading
export function isSectionEmpty(s: SectionRow): boolean {
  const c = s.content as unknown as Record<string, any>;
  switch (s.type) {
    case "about": return !c.body.trim();
    case "venue": return !c.details.trim() && !c.map_url.trim();
    case "contact": return !c.email.trim() && !c.phone.trim() && !c.note.trim();
    default: return c.items.length === 0;
  }
}

function Initial({ name }: { name: string }) {
  return (
    <span
      className="mx-auto flex h-24 w-24 items-center justify-center rounded-full text-2xl font-bold"
      style={{ background: "var(--ev-primary)", color: "var(--ev-on-primary)" }}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

function Body({ section, event }: { section: SectionRow; event: Pick<EventDetails, "mode" | "venue"> }) {
  switch (section.type) {
    case "about": {
      const c = section.content as AboutContent;
      return <p className="whitespace-pre-line leading-relaxed">{c.body}</p>;
    }

    case "schedule": {
      const c = section.content as ScheduleContent;
      return (
        <ol className="space-y-4">
          {c.items.map((item, i) => (
            <li key={i} className="flex gap-4">
              <span className="w-24 shrink-0 text-sm font-semibold" style={{ color: "var(--ev-primary)" }}>
                {item.time}
              </span>
              <div className="min-w-0 border-l-2 pl-4" style={{ borderColor: BORDER }}>
                <p className="font-semibold">{item.title}</p>
                {item.description && <p className="mt-1 whitespace-pre-line text-sm" style={MUTED}>{item.description}</p>}
              </div>
            </li>
          ))}
        </ol>
      );
    }

    case "speakers": {
      const c = section.content as SpeakersContent;
      return (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {c.items.map((p, i) => (
            <li key={i} className="rounded-lg border p-4 text-center" style={{ borderColor: BORDER }}>
              {p.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.photo_url} alt={p.name} className="mx-auto h-24 w-24 rounded-full object-cover" />
              ) : (
                <Initial name={p.name} />
              )}
              <p className="mt-3 font-semibold">{p.name}</p>
              {p.role && <p className="text-sm font-medium" style={{ color: "var(--ev-primary)" }}>{p.role}</p>}
              {p.bio && <p className="mt-2 whitespace-pre-line text-sm" style={MUTED}>{p.bio}</p>}
            </li>
          ))}
        </ul>
      );
    }

    case "sponsors": {
      const c = section.content as SponsorsContent;
      return (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {c.items.map((s, i) => {
            const href = safeUrl(s.website);
            const inner = (
              <>
                {s.logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.logo_url} alt={s.name} className="mx-auto h-16 w-full object-contain" />
                ) : null}
                <p className="mt-2 text-sm font-medium">{s.name}</p>
              </>
            );
            return (
              <li key={i} className="rounded-lg border p-4 text-center" style={{ borderColor: BORDER }}>
                {href ? <a href={href} {...linkProps} className="block hover:opacity-80">{inner}</a> : inner}
              </li>
            );
          })}
        </ul>
      );
    }

    case "venue": {
      const c = section.content as VenueContent;
      const map = safeUrl(c.map_url);
      return (
        <div className="space-y-3">
          <p className="font-semibold">{event.mode === "online" ? "Online event" : event.venue || "Venue to be announced"}</p>
          {c.details && <p className="whitespace-pre-line leading-relaxed">{c.details}</p>}
          {map && (
            <a href={map} {...linkProps} className="inline-block rounded-md px-4 py-2 text-sm font-semibold" style={{ background: "var(--ev-primary)", color: "var(--ev-on-primary)" }}>
              View on map
            </a>
          )}
        </div>
      );
    }

    case "faqs": {
      const c = section.content as FaqsContent;
      return (
        <div className="space-y-3">
          {c.items.map((f, i) => (
            <details key={i} className="rounded-lg border p-4" style={{ borderColor: BORDER }}>
              <summary className="cursor-pointer font-medium">{f.question}</summary>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed" style={MUTED}>{f.answer}</p>
            </details>
          ))}
        </div>
      );
    }

    case "contact": {
      const c = section.content as ContactContent;
      return (
        <div className="space-y-2">
          {c.email && (
            <p>
              Email:{" "}
              <a href={`mailto:${c.email}`} className="font-medium underline underline-offset-4" style={{ color: "var(--ev-primary)" }}>
                {c.email}
              </a>
            </p>
          )}
          {c.phone && (
            <p>
              Phone:{" "}
              <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className="font-medium underline underline-offset-4" style={{ color: "var(--ev-primary)" }}>
                {c.phone}
              </a>
            </p>
          )}
          {c.note && <p className="whitespace-pre-line" style={MUTED}>{c.note}</p>}
        </div>
      );
    }
  }
}

export function SectionView({
  section,
  event,
  heading,
}: {
  section: SectionRow;
  event: Pick<EventDetails, "mode" | "venue">;
  heading?: string; // event-aware title from lib/event-copy; falls back to the stored title
}) {
  return (
    <section id={section.type} className="scroll-mt-8 py-10">
      <Reveal>
        <h2 className="ev-heading text-3xl font-bold tracking-tight sm:text-4xl">
          {heading ?? (section.title || SECTION_LABELS[section.type])}
        </h2>
        <span className="ev-bar mb-6 mt-3 block h-1 w-14 rounded" style={{ background: "var(--ev-primary)" }} />
        <div className="ev-body">
          <Body section={section} event={event} />
        </div>
      </Reveal>
    </section>
  );
}
