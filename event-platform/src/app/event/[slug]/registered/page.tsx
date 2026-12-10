import Link from "next/link";
import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { formatDate, formatDateTime } from "@/lib/format";
import { getLandingPage } from "@/lib/queries/landing";
import { DEFAULT_THEME } from "@/lib/validations/landing";
import { ThemeShell } from "@/components/public-event/theme-shell";
import { appBaseUrl } from "@/lib/app-url";
import { checkInUrl, qrSvg } from "@/lib/qr";

export const metadata = {
  title: "Registration confirmed",
  robots: { index: false },
};

const BORDER = "color-mix(in srgb, var(--ev-text) 18%, transparent)";

// Visitors have no database access to registrations (by design), so this page uses the server-side
// service client. It requires BOTH the event link and the registration ID to match, and it shows
// only non-sensitive details: never the email address or phone number.
export default async function RegisteredPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ code?: string; mail?: string }>;
}) {
  const { slug } = await params;
  const { code, mail } = await searchParams;
  if (!code || !/^REG-[0-9A-F]{8}$/.test(code)) notFound();

  const admin = createServiceClient();
  const { data: event } = await admin
    .from("events")
    .select(
      "id,name,slug,event_date,start_time,end_time,mode,venue,organizer_name,contact_email",
    )
    .eq("slug", slug)
    .maybeSingle();
  if (!event) notFound();

  const { data: reg } = await admin
    .from("registrations")
    .select("registration_code,name,ticket_categories(name)")
    .eq("event_id", event.id)
    .eq("registration_code", code)
    .maybeSingle();
  if (!reg) notFound();

  const page = await getLandingPage(admin, event.id);
  const ticket: any = Array.isArray(reg.ticket_categories)
    ? reg.ticket_categories[0]
    : reg.ticket_categories;
  const time =
    event.start_time && event.end_time
      ? `${formatDateTime(event.start_time)} – ${formatDateTime(event.end_time)}`
      : "";
  const firstName = String(reg.name).split(" ")[0];
  const qr = await qrSvg(checkInUrl(await appBaseUrl(), event.id, reg.registration_code));

  const rows: [string, string][] = [
    ["Event", event.name],
    ["Date", formatDate(event.event_date)],
    ["Time", time],
    [
      "Where",
      event.mode === "online"
        ? "Online (the join link is in your email)"
        : (event.venue ?? ""),
    ],
    ["Ticket", ticket?.name ?? ""],
    ["Name", reg.name],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <ThemeShell theme={page?.theme ?? DEFAULT_THEME}>
      <main className="mx-auto max-w-xl px-4 py-12 sm:py-20">
        <div
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-full text-3xl font-bold"
          style={{
            background: "var(--ev-primary)",
            color: "var(--ev-on-primary)",
          }}
          aria-hidden
        >
          ✓
        </div>
        <h1 className="mt-6 text-center text-3xl font-bold">
          You are registered{firstName ? `, ${firstName}` : ""}!
        </h1>
        <p className="mt-2 text-center" style={{ opacity: 0.8 }}>
          Show this QR code at the entrance to check in.
        </p>

        <div
          className="mt-8 rounded-lg border p-6 text-center"
          style={{ borderColor: "var(--ev-primary)" }}
        >
          <p
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ opacity: 0.7 }}
          >
            Registration ID
          </p>
          <p
            className="mt-1 font-mono text-3xl font-bold tracking-wider"
            style={{ color: "var(--ev-primary)" }}
          >
            {reg.registration_code}
          </p>
          {/* Generated on the server by the qrcode library from our own URL, so it is safe to inline */}
          <div
            className="mx-auto mt-5 w-56 rounded-lg bg-white p-3 [&>svg]:h-auto [&>svg]:w-full"
            role="img"
            aria-label={`QR code for registration ${reg.registration_code}`}
            dangerouslySetInnerHTML={{ __html: qr }}
          />
          <p className="mt-3 text-sm" style={{ opacity: 0.7 }}>
            Tip: take a screenshot so you have it offline.
          </p>
        </div>

        <dl
          className="mt-6 divide-y rounded-lg border"
          style={{ borderColor: BORDER }}
        >
          {rows.map(([k, v]) => (
            <div
              key={k}
              className="flex flex-wrap justify-between gap-2 p-4"
              style={{ borderColor: BORDER }}
            >
              <dt className="text-sm" style={{ opacity: 0.7 }}>
                {k}
              </dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>

        <p
          role="status"
          className="mt-6 rounded-md border px-4 py-3 text-sm"
          style={{ borderColor: BORDER }}
        >
          {mail === "0"
            ? "We could not send the confirmation email. Please keep this page or write down your registration ID."
            : "A confirmation email is on its way to the address you provided. Check your spam folder if you cannot find it."}
        </p>

        {event.contact_email && (
          <p className="mt-4 text-center text-sm" style={{ opacity: 0.8 }}>
            Questions? Contact {event.organizer_name ?? "the organizer"} at{" "}
            <a
              href={`mailto:${event.contact_email}`}
              className="underline underline-offset-4"
              style={{ color: "var(--ev-primary)" }}
            >
              {event.contact_email}
            </a>
          </p>
        )}

        <div className="mt-8 text-center">
          <Link
            href={`/event/${event.slug}`}
            className="inline-block rounded-md px-6 py-3 font-semibold"
            style={{
              background: "var(--ev-primary)",
              color: "var(--ev-on-primary)",
            }}
          >
            Back to the event page
          </Link>
        </div>
      </main>
    </ThemeShell>
  );
}



