"use server";

import { revalidatePath } from "next/cache";
import { authorizeEvent } from "@/lib/event-access";
import { ensureLandingPage } from "@/lib/landing-defaults";
import { getSections } from "@/lib/queries/landing";
import { landingSaveSchema, type LandingActionState } from "@/lib/validations/landing";

// Saves the whole page in one go: look and text, banner, and the full ordered list of sections.
export async function saveLandingPage(eventId: string, input: unknown): Promise<LandingActionState> {
  const access = await authorizeEvent(eventId);
  if ("error" in access) return { error: access.error };
  const { supabase, userId, event } = access;

  const parsed = landingSaveSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: "Please fix the highlighted items.",
      issues: parsed.error.issues.map((i) => ({
        path: i.path.map((p) => (typeof p === "number" ? p : String(p))),
        message: i.message,
      })),
    };
  }
  const { page, banner_url, sections } = parsed.data;

  await ensureLandingPage(supabase, event);

  // 1. page settings
  const { error: pageError } = await supabase.from("landing_pages").upsert(
    {
      event_id: eventId,
      template: page.template,
      headline: page.headline,
      subheading: page.subheading,
      highlights: page.highlights,
      theme: page.theme,
    },
    { onConflict: "event_id" }
  );
  if (pageError) return { error: "Could not save the page. Please try again." };

  // 2. banner lives on the event so the event list and the page always agree
  const newBanner = banner_url || null;
  if (newBanner !== event.banner_url) {
    const { error } = await supabase.from("events").update({ banner_url: newBanner }).eq("id", eventId).eq("org_id", userId);
    if (error) return { error: "Could not save the banner. Please try again." };
  }

  // 3. sections: update the ones that exist, insert new ones, delete the ones that were removed
  const { data: existing, error: loadError } = await supabase.from("event_sections").select("id,type").eq("event_id", eventId);
  if (loadError) return { error: "Could not load the sections. Please try again." };
  const typeById = new Map((existing ?? []).map((r) => [r.id as string, r.type as string]));

  const keptIds = new Set<string>();
  const updates: { id: string; values: Record<string, unknown> }[] = [];
  const inserts: Record<string, unknown>[] = [];

  for (let position = 0; position < sections.length; position++) {
    const s = sections[position];
    const values = { title: s.title || null, content: s.content, position, is_visible: s.is_visible };
    if (s.id && typeById.has(s.id)) {
      if (typeById.get(s.id) !== s.type) return { error: "A section's type cannot be changed." };
      keptIds.add(s.id);
      updates.push({ id: s.id, values });
    } else {
      inserts.push({ event_id: eventId, type: s.type, ...values });
    }
  }

  const results = await Promise.all(
    updates.map((u) => supabase.from("event_sections").update(u.values).eq("id", u.id).eq("event_id", eventId))
  );
  if (results.some((r) => r.error)) return { error: "Could not save the sections. Please try again." };

  if (inserts.length > 0) {
    const { error } = await supabase.from("event_sections").insert(inserts);
    if (error) return { error: "Could not save the new sections. Please try again." };
  }

  const toDelete = (existing ?? []).map((r) => r.id as string).filter((id) => !keptIds.has(id));
  if (toDelete.length > 0) {
    const { error } = await supabase.from("event_sections").delete().in("id", toDelete).eq("event_id", eventId);
    if (error) return { error: "Could not remove deleted sections. Please try again." };
  }

  revalidatePath(`/dashboard/events/${eventId}`, "layout");
  revalidatePath(`/event/${event.slug}`);
  revalidatePath("/dashboard/events");

  // Return the saved sections so new ones get their database ids (next save updates, not duplicates)
  return { saved: true, sections: await getSections(supabase, eventId) };
}
