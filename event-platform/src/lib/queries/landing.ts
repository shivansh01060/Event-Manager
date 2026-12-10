import type { SupabaseClient } from "@supabase/supabase-js";
import {
  normalizeContent,
  normalizeTheme,
  type PageSettings,
  type SectionRow,
  type SectionType,
} from "@/lib/validations/landing";

export async function getLandingPage(supabase: SupabaseClient, eventId: string): Promise<PageSettings | null> {
  const { data, error } = await supabase
    .from("landing_pages")
    .select("template,headline,subheading,highlights,theme")
    .eq("event_id", eventId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;

  return {
    template: data.template === "bold" ? "bold" : "classic",
    headline: data.headline ?? "",
    subheading: data.subheading ?? "",
    highlights: Array.isArray(data.highlights) ? data.highlights.filter((h: unknown) => typeof h === "string") : [],
    theme: normalizeTheme(data.theme),
  };
}

export async function getSections(supabase: SupabaseClient, eventId: string): Promise<SectionRow[]> {
  const { data, error } = await supabase
    .from("event_sections")
    .select("id,type,title,content,position,is_visible")
    .eq("event_id", eventId)
    .order("position", { ascending: true });
  if (error) throw new Error(error.message);

  return (data ?? []).map((row: any) => ({
    id: row.id,
    type: row.type as SectionType,
    title: row.title,
    content: normalizeContent(row.type, row.content),
    position: row.position,
    is_visible: row.is_visible,
  }));
}
