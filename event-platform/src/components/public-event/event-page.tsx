import { formatDate, formatDateTime } from "@/lib/format";
import { getRegistrationStatus } from "@/lib/registration-status";
import { readableTextColor } from "@/lib/theme";
import { ctaLabel, fallbackTagline, sectionHeading } from "@/lib/event-copy";
import type { PublicEventView } from "@/lib/queries/public-event";
import { RegistrationPanel } from "@/components/public-event/registration-panel";
import { SectionView, isSectionEmpty } from "@/components/public-event/section-view";
import { ThemeShell } from "@/components/public-event/theme-shell";
import { Reveal } from "@/components/public-event/reveal";
import { AboutCard } from "@/components/public-event/about-card";
import { EventFooter } from "@/components/public-event/event-footer";
import type { AboutContent, ContactContent } from "@/lib/validations/landing";

// Splits the headline into words so they can arrive one after another on load.
// Screen readers get the plain text through aria-label.
function AnimatedHeadline({ text, className }: { text: string; className: string }) {
  return (
    <h1 className={className} aria-label={text}>
      <span aria-hidden>
        {text.split(/\s+/).map((w, i) => (
          <span key={i} className="ev-word" style={{ "--i": i } as React.CSSProperties}>
            {w}&nbsp;
          </span>
        ))}
      </span>
    </h1>
  );
}

// Renders an event's landing page. Used by /event/[slug] and by the owner's preview.
// Server-rendered; the only client JS is the small Reveal observer.
export function EventPage({ view, preview = false }: { view: PublicEventView; preview?: boolean }) {
  const { event, page, sections, tickets, eventRemaining, fields } = view;
  const { theme } = page;
  const onPrimary = readableTextColor(theme.primary);
  const bold = page.template === "bold";

  const status = getRegistrationStatus(event, tickets, eventRemaining, { ignoreStatus: preview });

  const headline = page.headline || event.name;
  const ctaText = ctaLabel(event.category);
  const subheading = page.subheading || fallbackTagline(event.category, event.name);
  const time =
    event.start_time && event.end_time
      ? `${formatDateTime(event.start_time)} – ${formatDateTime(event.end_time)}`
      : "";
  const info = [
    { label: "Date", value: event.event_date ? formatDate(event.event_date) : "" },
    { label: "Time", value: time },
    { label: "Where", value: event.mode === "online" ? "Online" : (event.venue ?? "") },
    { label: "Organizer", value: event.organizer_name ?? "" },
  ].filter((i) => i.value);

  const ctaButton = (
    <a
      href="#register"
      className="mt-8 inline-block rounded-md px-7 py-3.5 font-semibold shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4"
      style={bold ? { background: onPrimary, color: theme.primary } : { background: theme.primary, color: onPrimary }}
    >
      {ctaText}
    </a>
  );

  const heroCopy = (
    <div className={`ev-hero-copy relative mx-auto max-w-4xl px-4 ${bold ? "py-20 sm:py-32" : "py-12 text-center"}`}>
      {event.logo_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={event.logo_url}
          alt=""
          className={`ev-hero-fade mb-6 h-16 w-16 rounded-lg object-cover ${bold ? "bg-white/90" : "mx-auto"}`}
        />
      )}
      <AnimatedHeadline
        text={headline}
        className={bold ? "text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-7xl" : "text-4xl font-bold leading-tight tracking-tight sm:text-6xl"}
      />
      <div className="ev-hero-fade">
        {subheading && (
          <p className={`mt-5 max-w-2xl text-lg sm:text-xl ${bold ? "" : "mx-auto"}`} style={{ opacity: bold ? 0.9 : 0.8 }}>
            {subheading}
          </p>
        )}
        <dl className={`mt-8 flex flex-wrap gap-x-10 gap-y-4 ${bold ? "" : "justify-center"}`}>
          {info.map((i) => (
            <div key={i.label} className={bold ? "" : "text-center"}>
              <dt className="text-sm" style={{ opacity: 0.7 }}>{i.label}</dt>
              <dd className="font-semibold">{i.value}</dd>
            </div>
          ))}
        </dl>
        {ctaButton}
      </div>
    </div>
  );

  const visibleSections = sections.filter((s) => !isSectionEmpty(s));
  const aboutSection = visibleSections.find((s) => s.type === "about");
  const aboutBody = (aboutSection?.content as AboutContent | undefined)?.body || event.description || "";
  // About opens as a card and Contact lives in the footer, so both are left out of the main flow
  const otherSections = visibleSections.filter((s) => s.type !== "about" && s.type !== "contact");
  const contactSection = visibleSections.find((s) => s.type === "contact");
  const cardFacts = [...info, ...(event.category ? [{ label: "Category", value: event.category }] : [])];
  const footerTypes = [...(aboutBody ? (["about"] as const) : []), ...otherSections.map((s) => s.type)];
  

  return (
    <ThemeShell theme={theme}>
      {!preview && <div className="ev-progress" aria-hidden />}

      {bold ? (
        <header id="top" className="relative overflow-hidden" style={{ background: theme.primary, color: onPrimary }}>
          {event.banner_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={event.banner_url} alt="" className="ev-hero-media absolute inset-0 h-full w-full object-cover opacity-25" />
          )}
          {heroCopy}
        </header>
      ) : (
        <header id="top">
          {event.banner_url && (
            <div className="h-56 overflow-hidden sm:h-96">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={event.banner_url} alt="" className="ev-hero-media h-full w-full object-cover" />
            </div>
          )}
          {heroCopy}
        </header>
      )}

      <main className="mx-auto max-w-5xl px-4 pb-20">
        {page.highlights.length > 0 && (
          <ul className="grid gap-4 py-10 sm:grid-cols-2">
            {page.highlights.map((h, i) => (
              <li key={i}>
                <Reveal className="ev-fade flex items-start gap-3" delay={i * 90}>
                  <span
                    className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                    style={{ background: theme.primary, color: onPrimary }}
                    aria-hidden
                  >
                    ✓
                  </span>
                  <span className="text-lg font-medium">{h}</span>
                </Reveal>
              </li>
            ))}
          </ul>
        )}

        {aboutBody && (
          <AboutCard heading={sectionHeading("about", aboutSection?.title, event)} body={aboutBody} facts={cardFacts} />
        )}

        {otherSections.map((s) => (
          <SectionView key={s.id} section={s} event={event} heading={sectionHeading(s.type, s.title, event)} />
        ))}

        <Reveal className="ev-fade">
          <RegistrationPanel
            slug={event.slug}
            tickets={tickets}
            fields={fields}
            status={status}
            preview={preview}
            eventName={event.name}
            facts={info.filter((i) => i.label !== "Organizer")}
            ctaText={ctaText}
          />
        </Reveal>
      </main>

      <EventFooter
        event={event}
        sectionTypes={footerTypes}
        contact={(contactSection?.content as ContactContent | undefined) ?? null}
        contactHeading={sectionHeading("contact", contactSection?.title, event)}
        dateLine={event.event_date ? formatDate(event.event_date) : ""}
        ctaText={ctaText}
        colors={{ background: theme.background, text: theme.text }}
      />
    </ThemeShell>
  );
}
