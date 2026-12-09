import { redirect } from "next/navigation";
import type { SupabaseClient, User } from "@supabase/supabase-js";

// Returns the logged-in user if they belong to an ACTIVE organization.
// Not logged in -> redirects to /login. Missing or deactivated organization -> null.
// Server actions call this first, because hiding buttons in the UI is not security.
export async function getActiveOrgUser(supabase: SupabaseClient): Promise<User | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: org } = await supabase
    .from("organizations")
    .select("is_active")
    .eq("id", user.id)
    .single();

  return org?.is_active ? user : null;
}
