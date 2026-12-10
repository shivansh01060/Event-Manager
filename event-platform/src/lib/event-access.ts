import type { SupabaseClient } from "@supabase/supabase-js";
import { getActiveOrgUser } from "@/lib/auth";
import { getEventById, type EventDetails } from "@/lib/queries/events";
import { createClient } from "@/lib/supabase/server";

export type EventAccess = { supabase: SupabaseClient; userId: string; event: EventDetails } | { error: string };

// First line of every server action that changes an event: logged in, organization active,
// event belongs to this organization (and is not cancelled unless allowed).
export async function authorizeEvent(
  eventId: string,
  opts: { allowCancelled?: boolean } = {}
): Promise<EventAccess> {
  const supabase = await createClient();
  const user = await getActiveOrgUser(supabase);
  if (!user) return { error: "Your organization is not active." };
  const event = await getEventById(supabase, user.id, eventId);
  if (!event) return { error: "Event not found." };
  if (event.status === "cancelled" && !opts.allowCancelled) return { error: "A cancelled event cannot be changed." };
  return { supabase, userId: user.id, event };
}
