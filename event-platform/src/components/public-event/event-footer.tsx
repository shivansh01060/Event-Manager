import type { EventDetails } from "@/lib/queries/events";
import type { ContactContent, SectionType } from "@/lib/validations/landing";

const SHORT_LABELS: Record<SectionType, string> = {
  about: "About",
  schedule: "Schedule",
  speakers: "Speakers",
  sponsors: "Sponsors",
  venue: "Venue",
  faqs: "FAQs",
  contact: "Contact",
};

// Inverted colours (text colour as the background) so the footer clearly closes the page
export function EventFooter({
  event,
  sectionTypes,
  contact,
  contactHeading,
  dateLine,
  ctaText,
  colors,
}: {
  event: EventDetails;
  sectionTypes: SectionType[]; // sections actually shown, in page order
  contact: ContactContent | null;
  contactHeading: string;
  dateLine: string;
  ctaText: string;
  colors: { background: string; text: string }; // passed in directly so the footer never depends on a CSS variable
}) {
  const email = contact?.email || event.contact_email || "";
  const phone = contact?.phone || event.contact_phone || "";
  const where = event.mode === "online" ? "Online event" : event.venue || "";
  const linkClass = "underline-offset-4 hover:underline focus-visible:underline";

  return (
    <footer style={{ background: colors.text, color: colors.background }}>
      <div className="mx-auto grid max-w-5xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <p className="text-2xl font-bold tracking-tight">{event.name}</p>
          {(dateLine || where) && (
            <p className="mt-2" style={{ opacity: 0.75 }}>
              {[dateLine, where].filter(Boolean).join(", ")}
            </p>
          )}
          <a
            href="#register"
            className="mt-6 inline-block rounded-md px-5 py-2.5 text-sm font-semibold"
            style={{ background: "var(--ev-primary)", color: "var(--ev-on-primary)" }}
          >
            {ctaText}
          </a>
        </div>

        <nav aria-label="On this page">
          <p className="mb-3 font-semibold">On this page</p>
          <ul className="space-y-2" style={{ opacity: 0.8 }}>
            {sectionTypes.map((t) => (
              <li key={t}><a href={`#${t}`} className={linkClass}>{SHORT_LABELS[t]}</a></li>
            ))}
            {(email || phone || contact?.note) && <li><a href="#contact" className={linkClass}>Contact</a></li>}
            <li><a href="#register" className={linkClass}>Register</a></li>
          </ul>
        </nav>

        {(email || phone || contact?.note || event.organizer_name) && (
          <div id="contact" className="scroll-mt-8">
            <h2 className="mb-3 font-semibold">{contactHeading}</h2>
            {contact?.note && <p className="mb-3 whitespace-pre-line" style={{ opacity: 0.8 }}>{contact.note}</p>}
            <ul className="space-y-2" style={{ opacity: 0.8 }}>
              {event.organizer_name && <li>{event.organizer_name}</li>}
              {email && <li><a href={`mailto:${email}`} className={`${linkClass} break-all`}>{email}</a></li>}
              {phone && <li><a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={linkClass}>{phone}</a></li>}
            </ul>
          </div>
        )}
      </div>

      <div
        className="border-t"
        style={{ borderColor: `color-mix(in srgb, ${colors.background} 18%, transparent)` }}
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm" style={{ opacity: 0.7 }}>
          <p>© {new Date().getFullYear()} {event.organizer_name || event.name}</p>
          <a href="#top" className={linkClass}>Back to top</a>
        </div>
      </div>
    </footer>
  );
}
