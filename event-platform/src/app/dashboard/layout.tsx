import Link from "next/link";
import { LogOut } from "lucide-react";
import { DashboardNav } from "@/components/dashboard/nav";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();

  // getUser() asks Supabase to verify the token, so it cannot be faked with a forged cookie
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: org } = await supabase
    .from("organizations")
    .select("name, logo_url, is_active")
    .eq("id", user.id)
    .single();

  // Show a message instead of redirecting: a redirect to /login would bounce straight back
  // here (middleware sends logged-in users away from /login) and loop forever.
  if (!org || !org.is_active) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-semibold">
          {!org ? "Account setup incomplete" : "Organization deactivated"}
        </h1>
        <p className="max-w-md text-muted-foreground">
          {!org
            ? "Your login exists but no organization profile was found. Log out and sign up again."
            : "This organization has been deactivated by the platform admin."}
        </p>
        <form action={logout}>
          <Button type="submit">Log out</Button>
        </form>
      </main>
    );
  }

  const { data: events } = await supabase.from("events").select("id,name").eq("org_id", user.id);
  const initials = org.name.split(/\s+/).map((w: string) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-10 border-b bg-background">
        <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center gap-x-4 px-4">
          <Link href="/dashboard" className="flex items-center gap-3 md:border-r md:pr-6">
            {org.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={org.logo_url} alt="" className="size-9 rounded-md object-cover" />
            ) : (
              <span className="grid size-9 place-items-center rounded-md bg-primary font-semibold text-primary-foreground">{initials[0]}</span>
            )}
            <span className="hidden max-w-48 truncate font-semibold sm:inline">{org.name}</span>
          </Link>
          <DashboardNav events={events ?? []} />
          <form action={logout}>
            <Button type="submit" variant="outline"><LogOut />Log out</Button>
          </form>
          <span className="grid size-9 place-items-center rounded-full bg-muted text-sm font-medium">{initials}</span>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8">{children}</main>
    </div>
  );
}
