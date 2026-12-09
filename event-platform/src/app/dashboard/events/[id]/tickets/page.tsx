import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getEventById } from "@/lib/queries/events";
import { getRegistrationCount, getTickets } from "@/lib/queries/tickets";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RegistrationSettingsForm } from "@/components/tickets/registration-settings-form";
import { TicketManager } from "@/components/tickets/ticket-manager";

export const metadata = { title: "Tickets" };

export default async function TicketsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const event = await getEventById(supabase, user.id, id);
  if (!event) notFound();

  const [tickets, registered] = await Promise.all([getTickets(supabase, id), getRegistrationCount(supabase, id)]);
  const totalSeats = tickets.reduce((sum, t) => sum + t.quantity, 0);
  const limit = event.max_registrations;

  return (
    <div className="max-w-3xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Ticket categories</CardTitle>
          <CardDescription>
            All tickets are free. Categories decide who can register and how many seats each group gets.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {tickets.length} categor{tickets.length === 1 ? "y" : "ies"} · {totalSeats} seats in total · {registered} registered
          </p>
          {limit !== null && totalSeats > limit && (
            <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              Your tickets add up to {totalSeats} seats, but the event limit is {limit}. Registration stops at {limit}.
            </p>
          )}
          <TicketManager eventId={id} tickets={tickets} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Registration window and limit</CardTitle>
          <CardDescription>
            Registration stops automatically when seats run out or the closing time passes. Times use your device&apos;s timezone.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RegistrationSettingsForm
            eventId={id}
            start={event.registration_start}
            end={event.registration_end}
            max={limit}
          />
        </CardContent>
      </Card>
    </div>
  );
}
