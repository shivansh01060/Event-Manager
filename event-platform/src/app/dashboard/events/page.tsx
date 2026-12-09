import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getEvents } from "@/lib/queries/events";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/dashboard/status-badge";

export const metadata = { title: "Events" };

export default async function EventsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const events = await getEvents(supabase, user.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Events</h1>
          <p className="text-sm text-muted-foreground">Everything your organization has created.</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/events/new">+ Create event</Link>
        </Button>
      </div>

      {events.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <h2 className="text-lg font-semibold">No events yet</h2>
            <p className="max-w-sm text-sm text-muted-foreground">
              Create your first event, then build its landing page and open registrations.
            </p>
            <Button asChild>
              <Link href="/dashboard/events/new">Create your first event</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {events.map((e) => (
            <li key={e.id}>
              <Link href={`/dashboard/events/${e.id}`} className="block">
                <Card className="transition-colors hover:bg-muted/40">
                  <CardContent className="flex items-center gap-4 py-4">
                    {e.banner_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={e.banner_url} alt="" className="h-16 w-24 shrink-0 rounded-md object-cover" />
                    ) : (
                      <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-md bg-muted text-xl font-bold text-muted-foreground">
                        {e.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{e.name}</p>
                      <p className="truncate text-sm text-muted-foreground">
                        {formatDate(e.event_date)} · {e.mode === "online" ? "Online" : e.venue || "Venue not set"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {e.registration_count} registration{e.registration_count === 1 ? "" : "s"}
                      </p>
                    </div>
                    <StatusBadge status={e.status} />
                  </CardContent>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
