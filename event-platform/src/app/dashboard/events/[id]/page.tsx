import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getEventById } from "@/lib/queries/events";
import { getTickets } from "@/lib/queries/tickets";
import { formatDate, formatDateTime } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PublishPanel } from "@/components/events/publish-panel";

function Info({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 text-sm">{children || "Not set"}</dd>
    </div>
  );
}

export default async function EventOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const event = await getEventById(supabase, user.id, id);
  if (!event) notFound();

  const tickets = await getTickets(supabase, id);
  const blockers =
    tickets.length === 0
      ? ["Add at least one ticket category in the Tickets tab."]
      : [];

  const time =
    event.start_time && event.end_time
      ? `${formatDateTime(event.start_time)} – ${formatDateTime(event.end_time)}`
      : "";

  return (
    <div className="space-y-6">
      {event.banner_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={event.banner_url}
          alt="Event banner"
          className="h-48 w-full rounded-lg border object-cover sm:h-64"
        />
      )}

      <PublishPanel
        eventId={id}
        slug={event.slug}
        status={event.status}
        registrationsOpen={event.registrations_open}
        blockers={blockers}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Event details</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-5 sm:grid-cols-2">
            <Info label="Date">{formatDate(event.event_date)}</Info>
            <Info label="Time">{time}</Info>
            <Info label="Type">
              {event.mode === "online" ? "Online" : "Offline (in person)"}
            </Info>
            <Info label={event.mode === "online" ? "Join link" : "Venue"}>
              {event.mode === "online" ? event.online_link : event.venue}
            </Info>
            <Info label="Category">{event.category}</Info>
            <Info label="Organizer">{event.organizer_name}</Info>
            <Info label="Contact email">{event.contact_email}</Info>
            <Info label="Contact phone">{event.contact_phone}</Info>
          </dl>
          {event.description && (
            <div className="mt-6 border-t pt-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Description
              </p>
              <p className="mt-1 whitespace-pre-line text-sm">
                {event.description}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
