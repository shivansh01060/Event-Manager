import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getEventById } from "@/lib/queries/events";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { EventTabs } from "@/components/events/event-tabs";

export default async function EventLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // null for a missing event AND for another organization's event -> same 404 for both
  const event = await getEventById(supabase, user.id, id);
  if (!event) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Link href="/dashboard/events" className="text-sm text-muted-foreground hover:text-foreground">
          ← All events
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {event.logo_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={event.logo_url} alt="" className="h-10 w-10 rounded-md object-cover" />
          )}
          <h1 className="text-2xl font-bold tracking-tight">{event.name}</h1>
          <StatusBadge status={event.status} />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">/event/{event.slug}</p>
      </div>
      <EventTabs eventId={id} />
      {children}
    </div>
  );
}
