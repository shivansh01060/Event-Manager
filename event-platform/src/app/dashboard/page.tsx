import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getDashboardData } from "@/lib/queries/dashboard";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/dashboard/stat-card";
import { EventList } from "@/components/dashboard/event-list";
import { RecentRegistrations } from "@/components/dashboard/recent-registrations";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { shortDay } from "@/lib/chart-labels";
import { RegistrationsChart } from "@/components/charts/registrations-chart";
import { EventsChart } from "@/components/charts/events-chart";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const data = await getDashboardData(supabase, user.id);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            An overview of your events and registrations.
          </p>
        </div>
        {/* Page is built in Phase 2 */}
        <Button asChild>
          <Link href="/dashboard/events/new">+ Create event</Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total events" value={data.totalEvents} />
        <StatCard label="Active events" value={data.activeEvents} />
        <StatCard label="Total registrations" value={data.totalRegistrations} />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-base">Registrations, last 30 days</CardTitle>
          </CardHeader>
          <CardContent>
            <RegistrationsChart data={data.byDay.map((d) => ({ label: shortDay(d.day), count: d.count }))} />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Top events by registrations</CardTitle>
          </CardHeader>
          <CardContent>
            {data.perEvent.length === 0 ? (
              <p className="flex h-[220px] items-center justify-center text-center text-sm text-muted-foreground">
                Registrations will show here once people sign up.
              </p>
            ) : (
              <EventsChart data={data.perEvent} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <EventList
          title="Upcoming events"
          events={data.upcoming}
          emptyText="No upcoming events. Create your first event to get started."
        />
        <EventList
          title="Past events"
          events={data.past}
          emptyText="No past events yet."
        />
      </div>

      <RecentRegistrations items={data.recent} />
    </div>
  );
}



