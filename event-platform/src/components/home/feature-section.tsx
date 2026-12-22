import { AnalyticsCard } from "@/components/home/analytics-card";
import { CheckinCard } from "@/components/home/checkin-card";
import { ExportCard } from "@/components/home/export-card";
import { FormsCard } from "@/components/home/forms-card";
import { PageBuilderCard } from "@/components/home/page-builder-card";
import { TicketsCard } from "@/components/home/tickets-card";

export function FeatureSection() {
  return (
    <section id="features" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-20">
      <p className="text-sm text-muted-foreground">Features</p>
      <h2 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Everything your event needs</h2>
      <p className="mt-2 text-lg text-muted-foreground">One toolkit to run your events from start to finish.</p>
      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-6">
        <PageBuilderCard className="lg:col-span-4" />
        <TicketsCard className="lg:col-span-2" />
        <CheckinCard className="lg:col-span-2" />
        <FormsCard className="lg:col-span-4" />
        <AnalyticsCard className="lg:col-span-3" />
        <ExportCard className="lg:col-span-3" />
      </div>
    </section>
  );
}
