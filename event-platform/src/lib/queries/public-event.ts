import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { EventDetails } from "@/lib/queries/events";
import { getFormFields } from "@/lib/queries/form-fields";
import { getLandingPage, getSections } from "@/lib/queries/landing";
import { getRegistrationCount, getTickets } from "@/lib/queries/tickets";
import type { FormFieldRow } from "@/lib/validations/form";
import type { PageSettings, SectionRow } from "@/lib/validations/landing";

export type PublicTicket = {
  id: string;
  name: string;
  description: string | null;
  quantity: number;
  remaining: number;
};

// Everything the public page needs, in one object. Used by the real page and by the owner's preview.
export type PublicEventView = {
  event: EventDetails;
  page: PageSettings;
  sections: SectionRow[]; // visible sections only, in order
  tickets: PublicTicket[];
  eventRemaining: number | null; // seats left for the whole event, null = no overall limit
  fields: FormFieldRow[]; // the registration form, in order
};

// Public columns only: no org_id
const COLUMNS =
  "id,name,slug,description,category,event_date,start_time,end_time,mode,venue,online_link," +
  "organizer_name,contact_email,contact_phone,banner_url,logo_url,status,registrations_open," +
  "registration_start,registration_end,max_registrations,created_at";

async function buildView(
  supabase: SupabaseClient,
  event: EventDetails,
  mode: "public" | "preview"
): Promise<PublicEventView | null> {
  const [page, sections, fields, ticketRes] = await Promise.all([
    getLandingPage(supabase, event.id),
    getSections(supabase, event.id),
    getFormFields(supabase, event.id),
    supabase
      .from("ticket_categories")
      .select("id,name,description,quantity,position")
      .eq("event_id", event.id)
      .order("position", { ascending: true }),
  ]);
  if (!page) return null; // also hides events of deactivated organizations (RLS hides their page row)
  if (ticketRes.error) throw new Error(ticketRes.error.message);

  const remainingById = new Map<string, number>();
  let eventRemaining: number | null = null;

  if (mode === "public") {
    // Counts only, no personal data (security definer function from Phase 0)
    const { data, error } = await supabase.rpc("get_seat_availability", { p_event_id: event.id });
    if (error) throw new Error(error.message);
    for (const row of (data ?? []) as { ticket_category_id: string; remaining: number; event_remaining: number | null }[]) {
      remainingById.set(row.ticket_category_id, row.remaining);
      eventRemaining = row.event_remaining;
    }
  } else {
    // Owner preview of a draft: the function above only answers for published events
    const [tickets, total] = await Promise.all([getTickets(supabase, event.id), getRegistrationCount(supabase, event.id)]);
    for (const t of tickets) remainingById.set(t.id, Math.max(t.quantity - t.registered, 0));
    eventRemaining = event.max_registrations === null ? null : Math.max(event.max_registrations - total, 0);
  }

  const tickets: PublicTicket[] = (ticketRes.data ?? []).map((t: any) => {
    const own = remainingById.get(t.id) ?? t.quantity;
    return {
      id: t.id,
      name: t.name,
      description: t.description,
      quantity: t.quantity,
      // A ticket can never show more seats than the whole event has left
      remaining: eventRemaining === null ? own : Math.min(own, eventRemaining),
    };
  });

  return { event, page, sections: sections.filter((s) => s.is_visible), tickets, eventRemaining, fields };
}

// React cache(): the page and generateMetadata both call this, but it only hits the database once.
export const loadPublishedEvent = cache(async (slug: string): Promise<PublicEventView | null> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("events")
    .select(COLUMNS)
    .eq("slug", slug)
    .eq("status", "published") // drafts never open on the public URL, even for their owner
    .maybeSingle();
  if (!data) return null;
  return buildView(supabase, data as unknown as EventDetails, "public");
});

// The caller must already have verified that the event belongs to the logged-in organization.
export async function loadPreviewEvent(supabase: SupabaseClient, event: EventDetails): Promise<PublicEventView | null> {
  return buildView(supabase, event, "preview");
}
