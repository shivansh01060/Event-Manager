import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, CircleDot, Plus, TrendingUp, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getDashboardData } from "@/lib/queries/dashboard";
import { istDay } from "@/lib/format";
import { shortDay } from "@/lib/chart-labels";
import { Button } from "@/components/ui/button";
import { EventList } from "@/components/dashboard/event-list";
import { RecentRegistrations } from "@/components/dashboard/recent-registrations";
import { TrendChart } from "@/components/dashboard/trend-chart";

export const metadata = { title: "Dashboard" };

const DAY = 86_400_000;
const box = "rounded-xl border bg-background shadow-sm";
const control = "h-9 rounded-lg border bg-background px-3 text-sm";
const isDate = (v?: string) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

type Search = { days?: string; from?: string; to?: string; event?: string };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Search> }) {
  const q = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const days = [7, 30, 90].includes(Number(q.days)) ? Number(q.days) : 30;
  const custom = isDate(q.from) && isDate(q.to) && q.from! <= q.to!;
  const to = custom ? q.to! : istDay(new Date().toISOString());
  const from = custom ? q.from! : istDay(new Date(Date.now() - (days - 1) * DAY).toISOString());
  const start = new Date(`${from}T00:00:00+05:30`);
  const end = new Date(new Date(`${to}T00:00:00+05:30`).getTime() + DAY);
  const before = new Date(2 * start.getTime() - end.getTime());
  const head = { count: "exact" as const, head: true };

  let trend = supabase.from("registrations").select("created_at,events(name)")
    .gte("created_at", start.toISOString()).lt("created_at", end.toISOString()).limit(5000);
  if (q.event) trend = trend.eq("event_id", q.event);

  const [data, rows, previous, current, arrived, fresh] = await Promise.all([
    getDashboardData(supabase, user.id),
    trend,
    supabase.from("registrations").select("id", head).gte("created_at", before.toISOString()).lt("created_at", start.toISOString()),
    supabase.from("registrations").select("id", head).gte("created_at", start.toISOString()).lt("created_at", end.toISOString()),
    supabase.from("registrations").select("id", head).not("checked_in_at", "is", null),
    supabase.from("events").select("id", head).eq("org_id", user.id).gte("created_at", `${istDay(new Date().toISOString()).slice(0, 7)}-01`),
  ]);

  // Group sign-ups per day, then per event for the tooltip
  const perDay = new Map<string, Map<string, number>>();
  for (let t = start.getTime(); t < end.getTime(); t += DAY) perDay.set(istDay(new Date(t).toISOString()), new Map());
  for (const r of (rows.data ?? []) as unknown as { created_at: string; events: { name: string } | null }[]) {
    const day = perDay.get(istDay(r.created_at));
    const name = r.events?.name ?? "Unknown event";
    day?.set(name, (day.get(name) ?? 0) + 1);
  }
  const points = [...perDay].map(([day, m]) => ({
    label: shortDay(day),
    count: [...m.values()].reduce((a, b) => a + b, 0),
    detail: [...m].map(([n, c]) => `${n}: ${c}`).join(" · "),
  }));
  const csv = "data:text/csv;charset=utf-8," + encodeURIComponent(["Date,Sign-ups", ...[...perDay.keys()].map((d, i) => `${d},${points[i].count}`)].join("\n"));

  const events = [...data.upcoming, ...data.past];
  const countOf = (e: (typeof events)[number]) => (e as unknown as { registrations?: { count: number }[] }).registrations?.[0]?.count ?? 0;
  const top = [...events].sort((a, b) => countOf(b) - countOf(a)).slice(0, 5);
  const max = Math.max(1, ...top.map(countOf));
  const rate = data.totalRegistrations ? ((arrived.count ?? 0) / data.totalRegistrations) * 100 : 0;
  const change = previous.count ? (((current.count ?? 0) - previous.count) / previous.count) * 100 : null;

  const stats = [
    { icon: CalendarDays, label: "Total events", value: data.totalEvents, badge: `+${fresh.count ?? 0} this month`, note: `${data.past.length} past · ${data.upcoming.length} upcoming` },
    { icon: CircleDot, label: "Active events", value: data.activeEvents, badge: "Live now", note: `${data.upcoming.length} upcoming` },
    { icon: Users, label: "Total registrations", value: data.totalRegistrations.toLocaleString("en-IN"), badge: change === null ? "New" : `${change >= 0 ? "+" : ""}${change.toFixed(1)}%`, note: `${current.count ?? 0} in this period` },
    { icon: TrendingUp, label: "Check-in rate", value: `${rate.toFixed(1)}%`, badge: "All time", note: `${arrived.count ?? 0} checked in`, bar: rate },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">An overview of your events and registrations.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg border bg-background p-1 text-sm">
            {[7, 30, 90].map((d) => (
              <Link key={d} href={`/dashboard?days=${d}`} className={`rounded-md px-3 py-1 ${!custom && d === days ? "bg-neutral-800 text-white" : ""}`}>{d}D</Link>
            ))}
            <details className="relative">
              <summary className={`cursor-pointer list-none rounded-md px-3 py-1 ${custom ? "bg-neutral-800 text-white" : ""}`}>Custom</summary>
              <form className="absolute right-0 z-10 mt-2 flex w-52 flex-col gap-2 rounded-lg border bg-background p-3 shadow-lg">
                <input type="date" name="from" defaultValue={from} aria-label="From" className={control} />
                <input type="date" name="to" defaultValue={to} aria-label="To" className={control} />
                <Button type="submit">Apply</Button>
              </form>
            </details>
          </div>
          <span className={`${control} flex items-center`}>{shortDay(from)} – {shortDay(to)}</span>
          <Button asChild><Link href="/dashboard/events/new"><Plus />Create event</Link></Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ icon: Icon, label, value, badge, note, bar }) => (
          <div key={label} className={`${box} p-5`}>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Icon className="size-4" />{label}
              <span className="ml-auto rounded-md bg-muted px-2 py-0.5 text-xs text-foreground">{badge}</span>
            </div>
            <p className="mt-3 text-3xl font-semibold">{value}</p>
            <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
              {note}
              {bar !== undefined && <span className="h-2 w-16 rounded-full bg-muted"><span className="block h-full rounded-full bg-neutral-900" style={{ width: `${bar}%` }} /></span>}
            </div>
          </div>
        ))}
      </div>

      <div id="analytics" className="grid scroll-mt-20 gap-6 lg:grid-cols-5">
        <section className={`${box} min-w-0 p-5 lg:col-span-3`}>
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">Registrations, {custom ? "custom range" : `last ${days} days`}</h2>
              <p className="text-sm text-muted-foreground">Daily attendee sign-ups {shortDay(from)} – {shortDay(to)}</p>
            </div>
            <form className="flex gap-2">
              {custom ? (<><input type="hidden" name="from" value={from} /><input type="hidden" name="to" value={to} /></>) : <input type="hidden" name="days" value={days} />}
              <select name="event" defaultValue={q.event ?? ""} aria-label="Event" className={`${control} max-w-40`}>
                <option value="">All events</option>
                {events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
              <Button type="submit" variant="outline">Apply</Button>
              <Button asChild variant="outline"><a href={csv} download={`sign-ups-${from}-to-${to}.csv`}>Export CSV</a></Button>
            </form>
          </div>
          <TrendChart data={points} />
        </section>

        <section className={`${box} min-w-0 overflow-x-auto lg:col-span-2`}>
          <div className="flex items-center justify-between p-5">
            <h2 className="font-semibold">Top events by registrations</h2>
            <Link href="/dashboard/events" className="text-sm font-medium">View all</Link>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="border-y bg-muted/50 text-muted-foreground">
              <tr>{["Event", "Registrations", "Status", "Date"].map((h) => <th key={h} className="px-3 py-2 font-normal">{h}</th>)}</tr>
            </thead>
            <tbody>
              {top.map((e) => (
                <tr key={e.id} className="border-b last:border-0 hover:bg-muted/50">
                  <td className="px-3 py-3"><Link href={`/dashboard/events/${e.id}`}>{e.name}</Link></td>
                  <td className="px-3">
                    <span className="flex items-center gap-2">{countOf(e)}<span className="h-2 w-12 rounded-full bg-muted"><span className="block h-full rounded-full bg-neutral-900" style={{ width: `${(countOf(e) / max) * 100}%` }} /></span></span>
                  </td>
                  <td className="px-3"><span className="rounded-md border px-2 py-0.5 text-xs capitalize">{data.past.includes(e) ? "completed" : e.status}</span></td>
                  <td className="px-3 whitespace-nowrap">{e.event_date ? shortDay(e.event_date) : "Not set"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {top.length === 0 && <p className="p-5 text-sm text-muted-foreground">Create your first event to see it here.</p>}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <EventList title="Upcoming events" events={data.upcoming} emptyText="No upcoming events. Create your first event to get started." />
        <EventList title="Past events" events={data.past} emptyText="No past events yet." />
      </div>
      <RecentRegistrations items={data.recent} />
    </div>
  );
}
