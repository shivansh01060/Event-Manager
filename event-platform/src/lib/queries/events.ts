import type { SupabaseClient } from "@supabase/supabase-js";

export type EventStatus = "draft" | "published" | "unpublished" | "cancelled";

export type EventDetails = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category: string | null;
  event_date: string | null;
  start_time: string | null;
  end_time: string | null;
  mode: "online" | "offline";
  venue: string | null;
  online_link: string | null;
  organizer_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  banner_url: string | null;
  logo_url: string | null;
  status: EventStatus;
  registrations_open: boolean;
  registration_start: string | null; // ISO timestamps
  registration_end: string | null;
  max_registrations: number | null;
  created_at: string;
};

export type EventListItem = Pick<
  EventDetails,
  "id" | "name" | "slug" | "category" | "event_date" | "mode" | "venue" | "banner_url" | "status"
> & { registration_count: number };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DETAIL_COLUMNS =
  "id,name,slug,description,category,event_date,start_time,end_time,mode,venue,online_link," +
  "organizer_name,contact_email,contact_phone,banner_url,logo_url,status,registrations_open," +
  "registration_start,registration_end,max_registrations,created_at";

// RLS already restricts rows to the logged-in organization; .eq("org_id") makes the intent explicit.
export async function getEvents(supabase: SupabaseClient, orgId: string): Promise<EventListItem[]> {
  const { data, error } = await supabase
    .from("events")
    .select("id,name,slug,category,event_date,mode,venue,banner_url,status,registrations(count)")
    .eq("org_id", orgId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);

  return (data ?? []).map((row: any) => {
    const { registrations, ...event } = row;
    return { ...event, registration_count: registrations?.[0]?.count ?? 0 } as EventListItem;
  });
}

// Returns null when the event does not exist OR belongs to another organization.
export async function getEventById(
  supabase: SupabaseClient,
  orgId: string,
  eventId: string
): Promise<EventDetails | null> {
  if (!UUID.test(eventId)) return null; // avoids a Postgres "invalid uuid" error for URLs like /events/abc
  const { data, error } = await supabase
    .from("events")
    .select(DETAIL_COLUMNS)
    .eq("id", eventId)
    .eq("org_id", orgId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as EventDetails | null) ?? null;
}
