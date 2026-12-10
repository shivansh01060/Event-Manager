// PATH: src/app/dashboard/events/[id]/participants/[regId]/page.tsx
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getEventById } from "@/lib/queries/events";
import { getFormFields } from "@/lib/queries/form-fields";
import { getRegistration } from "@/lib/queries/participants";
import { formatDateTime } from "@/lib/format";
import { DeleteRegistrationButton } from "@/components/participants/delete-registration-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Participant" };

// Answers are stored as text, numbers or a list (checkboxes)
function show(value: unknown): string {
  if (value === undefined || value === null || value === "") return "—";
  return Array.isArray(value) ? value.join(", ") : String(value);
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1 whitespace-pre-line break-words text-sm">{children}</dd>
    </div>
  );
}

export default async function ParticipantDetailPage({ params }: { params: Promise<{ id: string; regId: string }> }) {
  const { id, regId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const event = await getEventById(supabase, user.id, id);
  if (!event) notFound();
  const [reg, fields] = await Promise.all([getRegistration(supabase, id, regId), getFormFields(supabase, id)]);
  if (!reg) notFound();

  // Answers in the order of the CURRENT form. Answers whose field was deleted later are still kept in the
  // database, so they are listed afterwards under their raw key.
  const known = new Set(fields.map((f) => f.field_key));
  const removed = Object.keys(reg.data).filter((k) => !known.has(k));

  return (
    <div className="max-w-3xl space-y-6">
      <Link href={`/dashboard/events/${id}/participants`} className="text-sm text-muted-foreground hover:text-foreground">
        ← All participants
      </Link>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{reg.name}</CardTitle>
          <p className="font-mono text-sm text-muted-foreground">{reg.registration_code}</p>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-5 sm:grid-cols-2">
            <Row label="Ticket">{reg.ticket_name}</Row>
            <Row label="Registered (IST)">{formatDateTime(reg.created_at)}</Row>
            <Row label="Email">{reg.email}</Row>
            <Row label="Phone">{show(reg.phone)}</Row>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Form answers</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-5 sm:grid-cols-2">
            {fields.map((f) => (
              <Row key={f.id} label={f.label}>
                {show(reg.data[f.field_key])}
              </Row>
            ))}
            {removed.map((k) => (
              <Row key={k} label={`${k} (field removed)`}>
                {show(reg.data[k])}
              </Row>
            ))}
          </dl>
        </CardContent>
      </Card>

      <DeleteRegistrationButton eventId={id} registrationId={regId} />
    </div>
  );
}
