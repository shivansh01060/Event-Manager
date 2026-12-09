import Link from "next/link";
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

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-10 border-b bg-background">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-4">
            <Link href="/dashboard" className="flex min-w-0 items-center gap-3">
              {org.logo_url ? (
                // Plain <img> avoids configuring next/image remote domains for Supabase Storage
                // eslint-disable-next-line @next/next/no-img-element
                <img src={org.logo_url} alt="" className="h-9 w-9 rounded-md object-cover" />
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
                  {org.name.charAt(0).toUpperCase()}
                </span>
              )}
              <span className="hidden truncate font-semibold sm:inline">{org.name}</span>
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              <Link href="/dashboard" className="rounded-md px-3 py-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                Dashboard
              </Link>
              <Link href="/dashboard/events" className="rounded-md px-3 py-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                Events
              </Link>
            </nav>
          </div>
          <form action={logout}>
            <Button type="submit" variant="outline" size="sm">
              Log out
            </Button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
