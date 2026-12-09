import type { SupabaseClient } from "@supabase/supabase-js";
import type { FormFieldRow } from "@/lib/validations/form";

export async function getFormFields(supabase: SupabaseClient, eventId: string): Promise<FormFieldRow[]> {
  const { data, error } = await supabase
    .from("form_fields")
    .select("id,field_key,label,type,required,options,validation,position")
    .eq("event_id", eventId)
    .order("position", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as FormFieldRow[];
}
