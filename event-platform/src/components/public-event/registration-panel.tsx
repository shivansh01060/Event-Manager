import type { PublicTicket } from "@/lib/queries/public-event";
import type { RegistrationStatus } from "@/lib/registration-status";
import type { FormFieldRow } from "@/lib/validations/form";
import { RegistrationForm } from "@/components/public-event/registration-form";

const BORDER = "color-mix(in srgb, var(--ev-text) 14%, transparent)";

// Left: what you're signing up for. Right: the form (or the ticket list when registration is closed).
export function RegistrationPanel({
  slug,
  tickets,
  fields,
  status,
  preview,
  eventName,
  facts,
  ctaText,
}: {
  slug: string;
  tickets: PublicTicket[];
  fields: FormFieldRow[];
  status: RegistrationStatus;
  preview: boolean;
  eventName: string;
  facts: { label: string; value: string }[];
  ctaText: string;
}) {
  const open = status.state === "open";

  return (
    <section id="register" className="scroll-mt-8 py-12">
      <div className="grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-10">
        <div className="md:sticky md:top-8 md:self-start">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {open ? "Grab your spot" : "Registration"}
          </h2>
          <span className="mb-5 mt-3 block h-1 w-14 rounded" style={{ background: "var(--ev-primary)" }} />
          <p className="text-lg font-semibold">{eventName}</p>
          <dl className="mt-4 space-y-3">
            {facts.map((f) => (
              <div key={f.label}>
                <dt className="text-sm" style={{ opacity: 0.65 }}>{f.label}</dt>
                <dd className="font-medium">{f.value}</dd>
              </div>
            ))}
          </dl>
          <p
            role="status"
            className="mt-6 rounded-lg px-4 py-3 text-sm font-medium"
            style={
              open
                ? { background: "color-mix(in srgb, var(--ev-primary) 12%, transparent)", color: "var(--ev-primary)" }
                : { border: `1px solid ${BORDER}` }
            }
          >
            {status.message}
          </p>
        </div>

        <div
          className="rounded-2xl border p-5 shadow-sm sm:p-8"
          style={{ borderColor: BORDER, background: "color-mix(in srgb, var(--ev-text) 3%, var(--ev-bg))" }}
        >
          {open ? (
            <RegistrationForm slug={slug} fields={fields} tickets={tickets} preview={preview} submitText={ctaText} />
          ) : tickets.length > 0 ? (
            <ul className="space-y-3">
              {tickets.map((t) => (
                <li key={t.id} className="rounded-xl border p-4" style={{ borderColor: BORDER }}>
                  <p className="font-semibold">{t.name}</p>
                  {t.description && <p className="mt-1 text-sm" style={{ opacity: 0.75 }}>{t.description}</p>}
                  <p className="mt-2 text-sm font-medium">
                    {t.remaining > 0 ? `${t.remaining} of ${t.quantity} seats left` : "Sold out"}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ opacity: 0.75 }}>Tickets will appear here once the organizer adds them.</p>
          )}
        </div>
      </div>
    </section>
  );
}
