"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { authorizeEvent } from "@/lib/event-access";

export type LifecycleState = { saved?: boolean; error?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function refresh(eventId: string, slug: string) {
  revalidatePath(`/dashboard/events/${eventId}`, "layout");
  revalidatePath(`/event/${slug}`);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/events");
}

// Cancel is final. The public page stops opening (only published events load) and the database
// function register_for_event() refuses new sign-ups for any event that is not published.
// Participants stay visible so the organizer can still export the list.
export async function cancelEvent(eventId: string): Promise<LifecycleState> {
  const access = await authorizeEvent(eventId); // a cancelled event is rejected here
  if ("error" in access) return { error: access.error };
  const { supabase, userId, event } = access;

  const { error } = await supabase
    .from("events")
    .update({ status: "cancelled" })
    .eq("id", eventId)
    .eq("org_id", userId);
  if (error) return { error: "Could not cancel the event. Please try again." };

  refresh(eventId, event.slug);
  return { saved: true };
}

// Event images are stored as <userId>/<eventId>-banner|logo|img-...  in the event-media bucket,
// so they can be found by that prefix. Best effort: a leftover file is harmless, a failed delete must not
// bring the event back, so errors are swallowed.
async function removeEventFiles(supabase: SupabaseClient, userId: string, eventId: string) {
  try {
    const bucket = supabase.storage.from("event-media");
    const { data } = await bucket.list(userId, { limit: 1000, search: `${eventId}-` });
    const paths = (data ?? []).filter((f) => f.name.startsWith(`${eventId}-`)).map((f) => `${userId}/${f.name}`);
    if (paths.length > 0) await bucket.remove(paths);
  } catch {
    /* ignore */
  }
}

// Permanent. The organizer must type the event name, and the server checks it again.
export async function deleteEvent(eventId: string, confirmName: string): Promise<LifecycleState> {
  const access = await authorizeEvent(eventId, { allowCancelled: true });
  if ("error" in access) return { error: access.error };
  const { supabase, userId, event } = access;

  if (typeof confirmName !== "string" || confirmName.trim() !== event.name) {
    return { error: "The name you typed does not match the event name." };
  }

  // Registrations first (RLS lets the owner delete them), then the event. The event delete then cascades
  // to its page, sections, tickets and form fields.
  const regs = await supabase.from("registrations").delete().eq("event_id", eventId);
  if (regs.error) return { error: "Could not delete the registrations. Nothing was deleted." };

  const { error } = await supabase.from("events").delete().eq("id", eventId).eq("org_id", userId);
  if (error) return { error: "Could not delete the event. Please try again." };

  await removeEventFiles(supabase, userId, eventId);
  refresh(eventId, event.slug);
  redirect("/dashboard/events"); // outside try/catch on purpose
}

// Removes one participant. This frees their seat. They are not notified.
export async function deleteRegistration(eventId: string, registrationId: string): Promise<LifecycleState> {
  const access = await authorizeEvent(eventId, { allowCancelled: true });
  if ("error" in access) return { error: access.error };
  const { supabase, event } = access;
  if (!UUID.test(registrationId)) return { error: "Registration not found." };

  const { data, error } = await supabase
    .from("registrations")
    .delete()
    .eq("id", registrationId)
    .eq("event_id", eventId) // the registration must belong to THIS event
    .select("id");
  if (error) return { error: "Could not delete the registration. Please try again." };
  if (!data || data.length === 0) return { error: "Registration not found." };

  revalidatePath(`/dashboard/events/${eventId}/participants`);
  revalidatePath(`/event/${event.slug}`);
  revalidatePath("/dashboard");
  redirect(`/dashboard/events/${eventId}/participants`);
}
