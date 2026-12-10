"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getEventById } from "@/lib/queries/events";
import { REGISTRATION_CODE } from "@/lib/qr";

// Marks a registration as checked in (or undoes it). Ownership is checked with the user's own
// session first; only then does the service client write, scoped to this event and code.
export async function setCheckIn(eventId: string, code: string, checkedIn: boolean): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const event = await getEventById(supabase, user.id, eventId);
  if (!event || !REGISTRATION_CODE.test(code)) return;

  let q = createServiceClient()
    .from("registrations")
    .update({ checked_in_at: checkedIn ? new Date().toISOString() : null })
    .eq("event_id", eventId)
    .eq("registration_code", code);
  if (checkedIn) q = q.is("checked_in_at", null); // keeps the first scan's time if scanned twice
  const { error } = await q;
  if (error) console.error("[check-in] update failed:", error.message);

  revalidatePath(`/dashboard/events/${eventId}/participants`);
  redirect(`/dashboard/events/${eventId}/check-in?code=${code}${checkedIn ? "&done=1" : ""}`);
}
