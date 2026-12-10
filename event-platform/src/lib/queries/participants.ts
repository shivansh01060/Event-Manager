import type { SupabaseClient } from "@supabase/supabase-js";
import { istDay } from "@/lib/format";
import type { EventDetails } from "@/lib/queries/events";
import type { TicketCategory } from "@/lib/queries/tickets";

export const PAGE_SIZE = 20;

export type ParticipantFilters = {
  q: string; // search text (name, email or phone)
  ticket: string; // ticket category id, "" = all
  from: string; // YYYY-MM-DD (IST), "" = no lower limit
  to: string; // YYYY-MM-DD (IST), inclusive, "" = no upper limit
  page: number; // 1-based
};

export type ParticipantRow = {
  id: string;
  registration_code: string;
  name: string;
  email: string;
  phone: string | null;
  created_at: string;
  ticket_name: string;
};

export type ExportRow = ParticipantRow & { data: Record<string, unknown> };

type SearchParams = Record<string, string | string[] | undefined>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IST_OFFSET = "+05:30";
const DAY_MS = 24 * 60 * 60 * 1000;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? (v[0] ?? "") : (v ?? ""));

function validDate(s: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return "";
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s ? s : "";
}

// Everything in the URL is untrusted text: clean it before it is used in a query.
export function parseFilters(sp: SearchParams): ParticipantFilters {
  const ticket = first(sp.ticket).trim();
  const page = Number.parseInt(first(sp.page), 10);
  return {
    q: first(sp.q).trim().slice(0, 100),
    ticket: UUID.test(ticket) ? ticket : "",
    from: validDate(first(sp.from).trim()),
    to: validDate(first(sp.to).trim()),
    page: Number.isFinite(page) && page >= 1 ? page : 1,
  };
}

// Builds "q=ann&ticket=...&page=2" (only the filters that are set), for links and the export button
export function filtersToQuery(f: ParticipantFilters, page?: number): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.ticket) p.set("ticket", f.ticket);
  if (f.from) p.set("from", f.from);
  if (f.to) p.set("to", f.to);
  if (page && page > 1) p.set("page", String(page));
  return p.toString();
}

const startOfDayIst = (d: string) => new Date(`${d}T00:00:00${IST_OFFSET}`).toISOString();
const startOfNextDayIst = (d: string) =>
  new Date(new Date(`${d}T00:00:00${IST_OFFSET}`).getTime() + DAY_MS).toISOString();

// The search text goes inside a PostgREST .or("a.ilike.%x%,b.ilike.%x%") string, where , ( ) " and \
// have a special meaning, and inside LIKE, where % and _ are wildcards. Remove the first group and
// escape the second so the person's text is always matched literally.
function searchTerm(q: string): string {
  return q
    .replace(/[,()"\\*]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[%_]/g, (c) => `\\${c}`);
}

// Same filters for the table, the count and the CSV export, so they can never disagree.
// `query` is a Supabase query builder right after .select(); its generic type is too long to write out.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applyFilters(query: any, eventId: string, f: ParticipantFilters) {
  let q = query.eq("event_id", eventId);
  if (f.ticket) q = q.eq("ticket_category_id", f.ticket);
  if (f.from) q = q.gte("created_at", startOfDayIst(f.from));
  if (f.to) q = q.lt("created_at", startOfNextDayIst(f.to));
  const term = searchTerm(f.q);
  if (term) q = q.or(`name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
  return q;
}

// The embedded ticket_categories(name) comes back as an object (or a 1-item array, depending on the typings)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ticketName(row: any): string {
  const t = Array.isArray(row.ticket_categories) ? row.ticket_categories[0] : row.ticket_categories;
  return t?.name ?? "Unknown ticket";
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toRow(r: any): ParticipantRow {
  return {
    id: r.id,
    registration_code: r.registration_code,
    name: r.name,
    email: r.email,
    phone: r.phone,
    created_at: r.created_at,
    ticket_name: ticketName(r),
  };
}

export type ParticipantPage = { rows: ParticipantRow[]; total: number; page: number; totalPages: number };

export async function getParticipants(
  supabase: SupabaseClient,
  eventId: string,
  f: ParticipantFilters
): Promise<ParticipantPage> {
  // Count first so a page number that is too high (old bookmark) is clamped instead of failing
  const countRes = await applyFilters(
    supabase.from("registrations").select("id", { count: "exact", head: true }),
    eventId,
    f
  );
  if (countRes.error) throw new Error(countRes.error.message);
  const total: number = countRes.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(f.page, totalPages);
  if (total === 0) return { rows: [], total, page, totalPages };

  const res = await applyFilters(
    supabase.from("registrations").select("id,registration_code,name,email,phone,created_at,ticket_categories(name)"),
    eventId,
    f
  )
    .order("created_at", { ascending: false })
    .order("id")
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (res.error) throw new Error(res.error.message);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { rows: (res.data ?? []).map((r: any) => toRow(r)), total, page, totalPages };
}

export type TicketStat = { id: string; name: string; quantity: number; registered: number; remaining: number };
export type ParticipantStats = {
  total: number;
  capacity: number; // seats that can be given out: ticket seats, or the event limit if that is lower
  remaining: number;
  tickets: TicketStat[];
  byDay: { day: string; count: number }[]; // last 14 days, oldest first
  checkedIn: number; // scanned in with a QR ticket
};

export async function getParticipantStats(
  supabase: SupabaseClient,
  event: EventDetails,
  tickets: TicketCategory[]
): Promise<ParticipantStats> {
  const total = tickets.reduce((sum, t) => sum + t.registered, 0);
  const ticketSeats = tickets.reduce((sum, t) => sum + t.quantity, 0);
  const capacity = event.max_registrations === null ? ticketSeats : Math.min(ticketSeats, event.max_registrations);

  // Registrations of the last 14 days, grouped per day (in IST) here in code
  const days: string[] = [];
  for (let i = 13; i >= 0; i--) days.push(istDay(new Date(Date.now() - i * DAY_MS).toISOString()));
  const since = new Date(Date.now() - 15 * DAY_MS).toISOString();
  const [{ data, error }, checkInRes] = await Promise.all([
    supabase
      .from("registrations")
      .select("created_at")
      .eq("event_id", event.id)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase
      .from("registrations")
      .select("id", { count: "exact", head: true })
      .eq("event_id", event.id)
      .not("checked_in_at", "is", null),
  ]);
  if (error) throw new Error(error.message);
  if (checkInRes.error) throw new Error(checkInRes.error.message);

  const counts = new Map<string, number>(days.map((d) => [d, 0]));
  for (const r of data ?? []) {
    const d = istDay((r as { created_at: string }).created_at);
    if (counts.has(d)) counts.set(d, (counts.get(d) ?? 0) + 1);
  }

  return {
    total,
    capacity,
    remaining: Math.max(capacity - total, 0),
    tickets: tickets.map((t) => ({
      id: t.id,
      name: t.name,
      quantity: t.quantity,
      registered: t.registered,
      remaining: Math.max(t.quantity - t.registered, 0),
    })),
    byDay: days.map((day) => ({ day, count: counts.get(day) ?? 0 })),
    checkedIn: checkInRes.count ?? 0,
  };
}

// One registration of this event (the event id is checked too, so an id from another event finds nothing)
export async function getRegistration(supabase: SupabaseClient, eventId: string, regId: string) {
  if (!UUID.test(regId)) return null;
  const { data, error } = await supabase
    .from("registrations")
    .select("id,registration_code,name,email,phone,created_at,data,ticket_categories(name)")
    .eq("id", regId)
    .eq("event_id", eventId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return { ...toRow(data), data: (data.data ?? {}) as Record<string, unknown> } as ExportRow;
}

// Every matching registration for the CSV. The API returns at most 1000 rows per request, so read in blocks.
export async function getAllForExport(
  supabase: SupabaseClient,
  eventId: string,
  f: ParticipantFilters
): Promise<ExportRow[]> {
  const BLOCK = 1000;
  const out: ExportRow[] = [];
  for (let from = 0; ; from += BLOCK) {
    const res = await applyFilters(
      supabase.from("registrations").select("id,registration_code,name,email,phone,created_at,data,ticket_categories(name)"),
      eventId,
      f
    )
      .order("created_at", { ascending: true })
      .order("id")
      .range(from, from + BLOCK - 1);
    if (res.error) throw new Error(res.error.message);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = (res.data ?? []) as any[];
    for (const r of rows) out.push({ ...toRow(r), data: (r.data ?? {}) as Record<string, unknown> });
    if (rows.length < BLOCK) break;
  }
  return out;
}



