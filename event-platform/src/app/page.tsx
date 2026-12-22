import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CalendarDays } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { DashboardMock } from "@/components/home/dashboard-mock";
import { FeatureMenu } from "@/components/home/feature-menu";
import { FeatureSection } from "@/components/home/feature-section";
import { HowItWorks } from "@/components/home/how-it-works";

export const metadata = { title: "Event Manager: run your events" };

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-10 border-b bg-white/90 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-8">
          <Link href="/" className="flex items-center gap-2 font-semibold"><CalendarDays className="size-6" /><span className="sr-only sm:not-sr-only">Event Manager</span></Link>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <FeatureMenu />
            <a href="#how-it-works" className="hidden md:block hover:text-foreground">How it works</a>
          </div>
          <div className="ml-auto flex gap-2">
            <Button asChild variant="ghost"><Link href="/login">Log in</Link></Button>
            <Button asChild><Link href="/signup">Get started</Link></Button>
          </div>
        </nav>
      </header>

      <main>
        <section className="bg-[radial-gradient(#d4d4d4_1px,transparent_1px)] bg-size-[18px_18px] px-4 py-16 text-center sm:py-20">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">Run your events, effortlessly</h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
            Create an event, build its landing page, collect registrations and manage participants, all in one place.
          </p>
          <div className="mt-8 mb-14 flex justify-center gap-3">
            <Button asChild size="lg"><Link href="/signup">Get started<ArrowRight /></Link></Button>
            <Button asChild size="lg" variant="outline"><Link href="/login">Log in</Link></Button>
          </div>
          <DashboardMock />
        </section>

        <FeatureSection />

        <HowItWorks />
      </main>

      <footer className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted-foreground">Event Manager</footer>
    </div>
  );
}
