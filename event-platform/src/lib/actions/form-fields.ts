"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getActiveOrgUser } from "@/lib/auth";
import { ensureDefaultFormFields } from "@/lib/form-defaults";
import { getEventById } from "@/lib/queries/events";
import { getFormFields } from "@/lib/queries/form-fields";
import {
  CORE_FIELD_KEYS,
  OPTION_TYPES,
  formFieldsSchema,
  type FieldValidation,
  type FormActionState,
} from "@/lib/validations/form";

type ParsedField = ReturnType<typeof formFieldsSchema.parse>[number];

// "College / University" -> "college_university". New keys never collide with existing ones.
function makeFieldKey(label: string, taken: Set<string>): string {
  const base =
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 40) || "field";
  let key = base;
  let i = 2;
  while (taken.has(key)) key = `${base}_${i++}`;
  taken.add(key);
  return key;
}

// Keep only the rules that make sense for the field type
function cleanValidation(f: ParsedField): FieldValidation {
  const v = f.validation;
  const pick = (entries: [string, number | undefined][]) =>
    Object.fromEntries(entries.filter(([, n]) => n !== undefined)) as FieldValidation;
  if (f.type === "text" || f.type === "textarea") return pick([["minLength", v.minLength], ["maxLength", v.maxLength]]);
  if (f.type === "number") return pick([["min", v.min], ["max", v.max]]);
  return {};
}

// The whole form is saved in one go: the client sends the full ordered list of fields.
// Existing fields keep their field_key forever (answers already stored use it), even if the label changes.
export async function saveFormFields(eventId: string, input: unknown): Promise<FormActionState> {
  const supabase = await createClient();
  const user = await getActiveOrgUser(supabase);
  if (!user) return { error: "Your organization is not active." };

  const event = await getEventById(supabase, user.id, eventId);
  if (!event) return { error: "Event not found." };
  if (event.status === "cancelled") return { error: "A cancelled event cannot be changed." };

  const parsed = formFieldsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      issues: parsed.error.issues.map((i) => ({
        index: typeof i.path[0] === "number" ? i.path[0] : -1,
        prop: String(i.path[1] ?? "form"),
        message: i.message,
      })),
    };
  }
  const fields = parsed.data;

  await ensureDefaultFormFields(supabase, eventId);
  const { data: existing, error: loadError } = await supabase
    .from("form_fields")
    .select("id, field_key")
    .eq("event_id", eventId);
  if (loadError) return { error: "Could not load the form. Please try again." };

  const rows = (existing ?? []) as { id: string; field_key: string }[];
  const keyById = new Map(rows.map((r) => [r.id, r.field_key]));
  const submittedIds = new Set(fields.map((f) => f.id).filter((id): id is string => !!id && keyById.has(id)));

  // Full name and email can never be removed
  if (rows.some((r) => CORE_FIELD_KEYS.includes(r.field_key) && !submittedIds.has(r.id))) {
    return { error: "Full name and Email are always collected and cannot be removed." };
  }

  const taken = new Set(rows.map((r) => r.field_key)); // includes fields being deleted: deletes run last
  const updates: { id: string; values: Record<string, unknown> }[] = [];
  const inserts: Record<string, unknown>[] = [];

  fields.forEach((f, position) => {
    const existingKey = f.id ? keyById.get(f.id) : undefined;
    const isCore = !!existingKey && CORE_FIELD_KEYS.includes(existingKey);
    const values = {
      label: f.label,
      // Core fields keep their type and are always required, whatever the client sent
      type: isCore ? (existingKey === "email" ? "email" : "text") : f.type,
      required: isCore ? true : f.required,
      options: !isCore && OPTION_TYPES.includes(f.type) ? f.options : [],
      validation: isCore ? {} : cleanValidation(f),
      position,
    };
    if (f.id && existingKey) updates.push({ id: f.id, values });
    else inserts.push({ event_id: eventId, field_key: makeFieldKey(f.label, taken), ...values });
  });

  const updateResults = await Promise.all(
    updates.map((u) => supabase.from("form_fields").update(u.values).eq("id", u.id).eq("event_id", eventId))
  );
  if (updateResults.some((r) => r.error)) return { error: "Could not save the form. Please try again." };

  if (inserts.length > 0) {
    const { error } = await supabase.from("form_fields").insert(inserts);
    if (error) return { error: "Could not save the new fields. Please try again." };
  }

  const toDelete = rows.filter((r) => !submittedIds.has(r.id)).map((r) => r.id);
  if (toDelete.length > 0) {
    const { error } = await supabase.from("form_fields").delete().in("id", toDelete).eq("event_id", eventId);
    if (error) return { error: "Could not remove deleted fields. Please try again." };
  }

  revalidatePath(`/dashboard/events/${eventId}/form`);
  // Return the saved list so the builder picks up the ids of newly created fields
  return { saved: true, fields: await getFormFields(supabase, eventId) };
}
