import { formatDate, formatDateTime } from "@/lib/format";
import { getRegistrationStatus } from "@/lib/registration-status";
import { readableTextColor } from "@/lib/theme";
import type { PublicEventView } from "@/lib/queries/public-event";
import { RegistrationPanel } from "@/components/public-event/registration-panel";
import {
  SectionView,
  isSectionEmpty,
} from "@/components/public-event/section-view";
import { ThemeShell } from "@/components/public-event/theme-shell";

// Renders an event's landing page. Used by the public route /event/[slug] and by the owner's preview.
// Pure server rendering: no client JavaScript is needed to read the page.
export function EventPage({
  view,
  preview = false,
}: {
  view: PublicEventView;
  preview?: boolean;
}) {
  const { event, page, sections, tickets, eventRemaining, fields } = view;
  const { theme } = page;
  const onPrimary = readableTextColor(theme.primary);
  const bold = page.template === "bold";

  // A draft preview shows what visitors will see once the event is published
  const status = getRegistrationStatus(event, tickets, eventRemaining, {
    ignoreStatus: preview,
  });

  const time =
    event.start_time && event.end_time
      ? `${formatDateTime(event.start_time)} – ${formatDateTime(event.end_time)}`
      : "";
  const info = [
    {
      label: "Date",
      value: event.event_date ? formatDate(event.event_date) : "",
    },
    { label: "Time", value: time },
    {
      label: "Where",
      value: event.mode === "online" ? "Online" : (event.venue ?? ""),
    },
    { label: "Category", value: event.category ?? "" },
    { label: "Organizer", value: event.organizer_name ?? "" },
  ].filter((i) => i.value);

  const cta = (
    <a
      href="#register"
      className="mt-6 inline-block rounded-md px-6 py-3 font-semibold shadow-sm hover:opacity-90"
      style={
        bold
          ? { background: onPrimary, color: theme.primary }
          : { background: theme.primary, color: onPrimary }
      }
    >
      Register now
    </a>
  );

  const infoList = (
    <dl
      className={`mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2 ${bold ? "" : "mx-auto max-w-2xl text-left"}`}
    >
      {info.map((i) => (
        <div key={i.label}>
          <dt
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ opacity: 0.7 }}
          >
            {i.label}
          </dt>
          <dd className="font-medium">{i.value}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <ThemeShell theme={theme}>
      {bold ? (
        <header
          className="relative overflow-hidden"
          style={{ background: theme.primary, color: onPrimary }}
        >
          {event.banner_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={event.banner_url}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-25"
            />
          )}
          <div className="relative mx-auto max-w-4xl px-4 py-14 sm:py-24">
            {event.logo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={event.logo_url}
                alt=""
                className="mb-5 h-16 w-16 rounded-lg bg-white/90 object-cover"
              />
            )}
            <h1 className="text-4xl font-extrabold leading-tight sm:text-6xl">
              {page.headline || event.name}
            </h1>
            {page.subheading && (
              <p
                className="mt-4 max-w-2xl text-lg sm:text-xl"
                style={{ opacity: 0.9 }}
              >
                {page.subheading}
              </p>
            )}
            {infoList}
            {cta}
          </div>
        </header>
      ) : (
        <header>
          {event.banner_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={event.banner_url}
              alt=""
              className="h-56 w-full object-cover sm:h-80"
            />
          )}
          <div className="mx-auto max-w-4xl px-4 py-10 text-center">
            {event.logo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={event.logo_url}
                alt=""
                className="mx-auto mb-4 h-16 w-16 rounded-lg object-cover"
              />
            )}
            <h1 className="text-3xl font-bold leading-tight sm:text-5xl">
              {page.headline || event.name}
            </h1>
            {page.subheading && (
              <p
                className="mx-auto mt-3 max-w-2xl text-lg"
                style={{ opacity: 0.8 }}
              >
                {page.subheading}
              </p>
            )}
            {infoList}
            {cta}
          </div>
        </header>
      )}

      <main className="mx-auto max-w-4xl px-4 pb-16">
        {page.highlights.length > 0 && (
          <ul className="grid gap-3 py-8 sm:grid-cols-2">
            {page.highlights.map((h, i) => (
              <li key={i} className="flex items-start gap-3">
                <span
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  style={{ background: theme.primary, color: onPrimary }}
                  aria-hidden
                >
                  ✓
                </span>
                <span className="font-medium">{h}</span>
              </li>
            ))}
          </ul>
        )}

        {sections
          .filter((s) => !isSectionEmpty(s))
          .map((s) => (
            <SectionView key={s.id} section={s} event={event} />
          ))}

        <RegistrationPanel
          slug={event.slug}
          tickets={tickets}
          fields={fields}
          status={status}
          preview={preview}
        />
      </main>

      <footer
        className="border-t px-4 py-6 text-center text-sm"
        style={{
          borderColor: "color-mix(in srgb, var(--ev-text) 18%, transparent)",
          opacity: 0.7,
        }}
      >
        {event.organizer_name
          ? `Organized by ${event.organizer_name}`
          : event.name}
      </footer>
    </ThemeShell>
  );
}
