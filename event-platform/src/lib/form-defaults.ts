import type { SupabaseClient } from "@supabase/supabase-js";

// Every event starts with these fields. Full name and email can never be removed.
const DEFAULT_FIELDS = [
  { field_key: "full_name", label: "Full name", type: "text", required: true },
  { field_key: "email", label: "Email", type: "email", required: true },
  { field_key: "phone", label: "Phone", type: "phone", required: false },
];

// Creates the default fields if the event has none yet (safe to call many times).
// Call it before reading or saving a form, and before an event is published.
export async function ensureDefaultFormFields(supabase: SupabaseClient, eventId: string): Promise<void> {
  const { count } = await supabase
    .from("form_fields")
    .select("id", { count: "exact", head: true })
    .eq("event_id", eventId);
  if ((count ?? 0) > 0) return;

  // If two requests race, the unique (event_id, field_key) constraint rejects the second: ignore it.
  await supabase.from("form_fields").insert(
    DEFAULT_FIELDS.map((f, position) => ({ event_id: eventId, ...f, options: [], validation: {}, position }))
  );
}
