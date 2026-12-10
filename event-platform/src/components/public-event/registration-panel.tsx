import type { PublicTicket } from "@/lib/queries/public-event";
import type { RegistrationStatus } from "@/lib/registration-status";
import type { FormFieldRow } from "@/lib/validations/form";
import { RegistrationForm } from "@/components/public-event/registration-form";

const BORDER = "color-mix(in srgb, var(--ev-text) 18%, transparent)";

// Shows whether registration is open. When it is, the visitor sees the form. Otherwise the
// ticket categories stay visible (with seats left) but there is nothing to submit.
export function RegistrationPanel({
  slug,
  tickets,
  fields,
  status,
  preview,
}: {
  slug: string;
  tickets: PublicTicket[];
  fields: FormFieldRow[];
  status: RegistrationStatus;
  preview: boolean;
}) {
  const open = status.state === "open";

  return (
    <section id="register" className="scroll-mt-8 py-8">
      <h2 className="text-2xl font-bold">Register</h2>
      <span className="mb-5 mt-2 block h-1 w-12 rounded" style={{ background: "var(--ev-primary)" }} />

      <p
        role="status"
        className="mb-6 rounded-md border px-4 py-3 text-sm font-medium"
        style={open ? { borderColor: "var(--ev-primary)", color: "var(--ev-primary)" } : { borderColor: BORDER }}
      >
        {status.message}
      </p>

      {open ? (
        <RegistrationForm slug={slug} fields={fields} tickets={tickets} preview={preview} />
      ) : (
        tickets.length > 0 && (
          <ul className="grid gap-3 sm:grid-cols-2">
            {tickets.map((t) => (
              <li key={t.id} className="rounded-lg border p-4" style={{ borderColor: BORDER }}>
                <p className="font-semibold">{t.name}</p>
                {t.description && <p className="mt-1 text-sm" style={{ opacity: 0.75 }}>{t.description}</p>}
                <p className="mt-2 text-sm font-medium">{t.remaining > 0 ? `${t.remaining} of ${t.quantity} seats left` : "Sold out"}</p>
              </li>
            ))}
          </ul>
        )
      )}
    </section>
  );
}
