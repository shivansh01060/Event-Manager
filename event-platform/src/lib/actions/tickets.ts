"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getActiveOrgUser } from "@/lib/auth";
import { getEventById } from "@/lib/queries/events";
import type { EventActionState } from "@/lib/validations/event";
import {
  settingsSchema,
  ticketSchema,
  type SettingsInput,
  type TicketInput,
} from "@/lib/validations/tickets";

const MAX_TICKETS = 20;

type Ctx = { supabase: SupabaseClient; userId: string } | { error: string };

// Every action starts here: logged in, organization active, event belongs to this organization.
async function authorize(eventId: string): Promise<Ctx> {
  const supabase = await createClient();
  const user = await getActiveOrgUser(supabase);
  if (!user) return { error: "Your organization is not active." };
  const event = await getEventById(supabase, user.id, eventId);
  if (!event) return { error: "Event not found." };
  if (event.status === "cancelled") return { error: "A cancelled event cannot be changed." };
  return { supabase, userId: user.id };
}

const refresh = (eventId: string) => revalidatePath(`/dashboard/events/${eventId}/tickets`);

export async function saveRegistrationSettings(
  eventId: string,
  input: SettingsInput
): Promise<EventActionState> {
  const ctx = await authorize(eventId);
  if ("error" in ctx) return { error: ctx.error };

  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { fieldErrors: { ...parsed.error.flatten().fieldErrors } };

  const max = parsed.data.max_registrations ? Number(parsed.data.max_registrations) : null;
  if (max !== null) {
    const { count } = await ctx.supabase
      .from("registrations")
      .select("id", { count: "exact", head: true })
      .eq("event_id", eventId);
    if ((count ?? 0) > max) {
      return {
        fieldErrors: {
          max_registrations: [`${count} people have already registered, so the limit cannot be lower than that.`],
        },
      };
    }
  }

  const { error } = await ctx.supabase
    .from("events")
    .update({
      registration_start: parsed.data.registration_start || null,
      registration_end: parsed.data.registration_end || null,
      max_registrations: max,
    })
    .eq("id", eventId)
    .eq("org_id", ctx.userId);
  if (error) return { error: "Could not save the settings. Please try again." };

  refresh(eventId);
  return { saved: true };
}

export async function createTicket(eventId: string, input: TicketInput): Promise<EventActionState> {
  const ctx = await authorize(eventId);
  if ("error" in ctx) return { error: ctx.error };

  const parsed = ticketSchema.safeParse(input);
  if (!parsed.success) return { fieldErrors: { ...parsed.error.flatten().fieldErrors } };

  const { data: existing } = await ctx.supabase.from("ticket_categories").select("name").eq("event_id", eventId);
  const names = (existing ?? []).map((t) => String(t.name).toLowerCase());
  if (names.length >= MAX_TICKETS) return { error: `You can have at most ${MAX_TICKETS} ticket categories.` };
  if (names.includes(parsed.data.name.toLowerCase())) {
    return { fieldErrors: { name: ["A ticket category with this name already exists."] } };
  }

  const { error } = await ctx.supabase.from("ticket_categories").insert({
    event_id: eventId,
    name: parsed.data.name,
    description: parsed.data.description || null,
    quantity: Number(parsed.data.quantity),
    position: names.length,
  });
  if (error) return { error: "Could not add the ticket category. Please try again." };

  refresh(eventId);
  return { saved: true };
}

export async function updateTicket(
  eventId: string,
  ticketId: string,
  input: TicketInput
): Promise<EventActionState> {
  const ctx = await authorize(eventId);
  if ("error" in ctx) return { error: ctx.error };

  const parsed = ticketSchema.safeParse(input);
  if (!parsed.success) return { fieldErrors: { ...parsed.error.flatten().fieldErrors } };

  const { data: tickets } = await ctx.supabase
    .from("ticket_categories")
    .select("id,name,registrations(count)")
    .eq("event_id", eventId);
  const current: any = (tickets ?? []).find((t) => t.id === ticketId);
  if (!current) return { error: "Ticket category not found." };

  const registered: number = current.registrations?.[0]?.count ?? 0;
  const quantity = Number(parsed.data.quantity);
  if (quantity < registered) {
    return { fieldErrors: { quantity: [`${registered} people already hold this ticket, so it cannot go below ${registered}.`] } };
  }
  const clash = (tickets ?? []).some(
    (t) => t.id !== ticketId && String(t.name).toLowerCase() === parsed.data.name.toLowerCase()
  );
  if (clash) return { fieldErrors: { name: ["A ticket category with this name already exists."] } };

  const { error } = await ctx.supabase
    .from("ticket_categories")
    .update({ name: parsed.data.name, description: parsed.data.description || null, quantity })
    .eq("id", ticketId)
    .eq("event_id", eventId);
  if (error) return { error: "Could not save the ticket category. Please try again." };

  refresh(eventId);
  return { saved: true };
}

export async function deleteTicket(eventId: string, ticketId: string): Promise<EventActionState> {
  const ctx = await authorize(eventId);
  if ("error" in ctx) return { error: ctx.error };

  const { data: tickets } = await ctx.supabase
    .from("ticket_categories")
    .select("id,registrations(count)")
    .eq("event_id", eventId);
  const current: any = (tickets ?? []).find((t) => t.id === ticketId);
  if (!current) return { error: "Ticket category not found." };

  const registered: number = current.registrations?.[0]?.count ?? 0;
  if (registered > 0) {
    return { error: `${registered} people already registered with this ticket, so it cannot be deleted.` };
  }

  const { error } = await ctx.supabase.from("ticket_categories").delete().eq("id", ticketId).eq("event_id", eventId);
  if (error) return { error: "Could not delete the ticket category. Please try again." };

  refresh(eventId);
  return { saved: true };
}
