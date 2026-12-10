import type { SupabaseClient } from "@supabase/supabase-js";
import { istDay } from "@/lib/format";

const DAY_MS = 24 * 60 * 60 * 1000;

export type DashboardEvent = {
  id: string;
  name: string;
  slug: string;
  status: "draft" | "published" | "unpublished" | "cancelled";
  event_date: string | null;
  venue: string | null;
  mode: "online" | "offline";
};

export type RecentRegistration = {
  id: string;
  registration_code: string;
  name: string;
  email: string;
  created_at: string;
  event_name: string;
};

export async function getDashboardData(
  supabase: SupabaseClient,
  orgId: string,
) {
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD (server time, UTC on Vercel)

  // RLS already limits all three queries to this organization; .eq("org_id") is a second safety net.
  const since = new Date(Date.now() - 31 * DAY_MS).toISOString();
  const [eventsRes, countRes, recentRes, trendRes] = await Promise.all([
    supabase
      .from("events")
      .select("id,name,slug,status,event_date,venue,mode,registrations(count)")
      .eq("org_id", orgId),
    supabase.from("registrations").select("id", { count: "exact", head: true }),
    supabase
      .from("registrations")
      .select("id,registration_code,name,email,created_at,events(name)")
      .order("created_at", { ascending: false })
      .limit(5),
    // For the 30-day chart: only timestamps, grouped per day (IST) below
    supabase
      .from("registrations")
      .select("created_at")
      .gte("created_at", since)
      .limit(5000),
  ]);

  if (eventsRes.error) throw new Error(eventsRes.error.message);
  if (countRes.error) throw new Error(countRes.error.message);
  if (recentRes.error) throw new Error(recentRes.error.message);
  if (trendRes.error) throw new Error(trendRes.error.message);

  const events = (eventsRes.data ?? []) as DashboardEvent[];

  // Past = has a date before today. Everything else (future date or no date yet) counts as upcoming.
  const isPast = (e: DashboardEvent) =>
    e.event_date !== null && e.event_date < today;
  const upcoming = events
    .filter((e) => !isPast(e) && e.status !== "cancelled")
    .sort((a, b) =>
      (a.event_date ?? "9999").localeCompare(b.event_date ?? "9999"),
    );
  const past = events
    .filter(isPast)
    .sort((a, b) => (b.event_date ?? "").localeCompare(a.event_date ?? ""));

  // "Active" = published and not finished yet
  const activeCount = events.filter(
    (e) => e.status === "published" && !isPast(e),
  ).length;

  const recent: RecentRegistration[] = (recentRes.data ?? []).map((r: any) => {
    const ev = Array.isArray(r.events) ? r.events[0] : r.events;
    return {
      id: r.id,
      registration_code: r.registration_code,
      name: r.name,
      email: r.email,
      created_at: r.created_at,
      event_name: ev?.name ?? "Unknown event",
    };
  });

  const days: string[] = [];
  for (let i = 29; i >= 0; i--) days.push(istDay(new Date(Date.now() - i * DAY_MS).toISOString()));
  const perDay = new Map<string, number>(days.map((d) => [d, 0]));
  for (const r of trendRes.data ?? []) {
    const d = istDay((r as { created_at: string }).created_at);
    if (perDay.has(d)) perDay.set(d, (perDay.get(d) ?? 0) + 1);
  }

  // registrations(count) comes back as [{ count: n }]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const perEvent = ((eventsRes.data ?? []) as any[])
    .map((e) => ({ name: e.name as string, count: (e.registrations?.[0]?.count as number) ?? 0 }))
    .filter((e) => e.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return {
    byDay: days.map((day) => ({ day, count: perDay.get(day) ?? 0 })), // last 30 days, oldest first
    perEvent, // top 8 events by registrations
    totalEvents: events.length,
    activeEvents: activeCount,
    totalRegistrations: countRes.count ?? 0,
    upcoming,
    past,
    recent,
  };
}



