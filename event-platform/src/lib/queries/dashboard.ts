import type { SupabaseClient } from "@supabase/supabase-js";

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
  const [eventsRes, countRes, recentRes] = await Promise.all([
    supabase
      .from("events")
      .select("id,name,slug,status,event_date,venue,mode")
      .eq("org_id", orgId),
    supabase.from("registrations").select("id", { count: "exact", head: true }),
    supabase
      .from("registrations")
      .select("id,registration_code,name,email,created_at,events(name)")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  if (eventsRes.error) throw new Error(eventsRes.error.message);
  if (countRes.error) throw new Error(countRes.error.message);
  if (recentRes.error) throw new Error(recentRes.error.message);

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

  return {
    totalEvents: events.length,
    activeEvents: activeCount,
    totalRegistrations: countRes.count ?? 0,
    upcoming,
    past,
    recent,
  };
}
