import type { SupabaseClient } from "@supabase/supabase-js";

export type TicketCategory = {
  id: string;
  name: string;
  description: string | null;
  quantity: number;
  position: number;
  registered: number; // how many people already hold this ticket
};

export async function getTickets(
  supabase: SupabaseClient,
  eventId: string,
): Promise<TicketCategory[]> {
  const { data, error } = await supabase
    .from("ticket_categories")
    .select("id,name,description,quantity,position,registrations(count)")
    .eq("event_id", eventId)
    .order("position", { ascending: true });
  if (error) throw new Error(error.message);

  return (data ?? []).map((row: any) => {
    const { registrations, ...ticket } = row;
    return {
      ...ticket,
      registered: registrations?.[0]?.count ?? 0,
    } as TicketCategory;
  });
}

export async function getRegistrationCount(
  supabase: SupabaseClient,
  eventId: string,
): Promise<number> {
  const { count, error } = await supabase
    .from("registrations")
    .select("id", { count: "exact", head: true })
    .eq("event_id", eventId);
  if (error) throw new Error(error.message);
  return count ?? 0;
}
