"use server";

import { revalidatePath } from "next/cache";
import { authorizeEvent } from "@/lib/event-access";
import { ensureDefaultFormFields } from "@/lib/form-defaults";
import { ensureLandingPage } from "@/lib/landing-defaults";
import type { EventActionState } from "@/lib/validations/event";

function refresh(eventId: string, slug: string) {
  revalidatePath(`/dashboard/events/${eventId}`, "layout");
  revalidatePath(`/event/${slug}`);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/events");
}

export async function publishEvent(eventId: string): Promise<EventActionState> {
  const access = await authorizeEvent(eventId);
  if ("error" in access) return { error: access.error };
  const { supabase, userId, event } = access;
  if (event.status === "published") return { saved: true };

  // Rules the server enforces (the button is only hidden in the UI)
  const { count } = await supabase
    .from("ticket_categories")
    .select("id", { count: "exact", head: true })
    .eq("event_id", eventId);
  if ((count ?? 0) === 0) return { error: "Add at least one ticket category before publishing." };

  // An event must never go live without a form or a page
  await ensureDefaultFormFields(supabase, eventId);
  await ensureLandingPage(supabase, event);

  const { error } = await supabase
    .from("events")
    .update({ status: "published" })
    .eq("id", eventId)
    .eq("org_id", userId);
  if (error) return { error: "Could not publish the event. Please try again." };

  refresh(eventId, event.slug);
  return { saved: true };
}

export async function unpublishEvent(eventId: string): Promise<EventActionState> {
  const access = await authorizeEvent(eventId);
  if ("error" in access) return { error: access.error };
  const { supabase, userId, event } = access;
  if (event.status !== "published") return { saved: true };

  const { error } = await supabase
    .from("events")
    .update({ status: "unpublished" })
    .eq("id", eventId)
    .eq("org_id", userId);
  if (error) return { error: "Could not unpublish the event. Please try again." };

  refresh(eventId, event.slug);
  return { saved: true };
}

// "Close registrations" keeps the page visible but stops new sign-ups. It can be reopened.
export async function setRegistrationsOpen(eventId: string, open: boolean): Promise<EventActionState> {
  const access = await authorizeEvent(eventId);
  if ("error" in access) return { error: access.error };
  const { supabase, userId, event } = access;

  const { error } = await supabase
    .from("events")
    .update({ registrations_open: open })
    .eq("id", eventId)
    .eq("org_id", userId);
  if (error) return { error: "Could not update registrations. Please try again." };

  refresh(eventId, event.slug);
  return { saved: true };
}
