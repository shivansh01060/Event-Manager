import type { SupabaseClient } from "@supabase/supabase-js";
import type { EventDetails } from "@/lib/queries/events";
import { DEFAULT_THEME } from "@/lib/validations/landing";

// Gives a new event a starting landing page so the organizer never faces a blank builder.
// "headline is null" marks a page that was never set up: Phase 2 creates the row with no values,
// and after seeding the headline is always a string (possibly empty), so this runs only once.
// Safe to call many times.
export async function ensureLandingPage(supabase: SupabaseClient, event: EventDetails): Promise<void> {
  const { data: page } = await supabase
    .from("landing_pages")
    .select("headline")
    .eq("event_id", event.id)
    .maybeSingle();
  if (page && page.headline !== null) return;

  const { error } = await supabase.from("landing_pages").upsert(
    {
      event_id: event.id,
      template: "classic",
      headline: event.name,
      subheading: "",
      highlights: [],
      theme: DEFAULT_THEME,
    },
    { onConflict: "event_id" }
  );
  if (error) return;

  const { count } = await supabase
    .from("event_sections")
    .select("id", { count: "exact", head: true })
    .eq("event_id", event.id);
  if ((count ?? 0) > 0) return;

  await supabase.from("event_sections").insert([
    { event_id: event.id, type: "about", position: 0, content: { body: event.description ?? "" } },
    {
      event_id: event.id,
      type: "venue",
      position: 1,
      content: {
        details:
          event.mode === "online"
            ? "This is an online event. The join link is shared with registered participants."
            : event.venue ?? "",
        map_url: "",
      },
    },
    {
      event_id: event.id,
      type: "contact",
      position: 2,
      content: { email: event.contact_email ?? "", phone: event.contact_phone ?? "", note: "" },
    },
  ]);
}
