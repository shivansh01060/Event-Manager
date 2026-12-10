import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ensureLandingPage } from "@/lib/landing-defaults";
import { getEventById } from "@/lib/queries/events";
import { loadPreviewEvent } from "@/lib/queries/public-event";
import { EventPage } from "@/components/public-event/event-page";

export const metadata = { title: "Preview" };

// Owner-only: shows the page as visitors will see it, even while the event is still a draft.
export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const event = await getEventById(supabase, user.id, id); // null for foreign events
  if (!event) notFound();

  await ensureLandingPage(supabase, event);
  const view = await loadPreviewEvent(supabase, event);
  if (!view) notFound();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <span>
          <strong>Preview.</strong>{" "}
          {event.status === "published"
            ? "This is your live page."
            : "Only you can see this. Visitors can open the page after you publish."}
        </span>
        <Link href={`/dashboard/events/${id}/landing`} className="font-medium underline underline-offset-4">
          Back to the builder
        </Link>
      </div>
      <div className="overflow-hidden rounded-lg border shadow-sm">
        <EventPage view={view} preview />
      </div>
    </div>
  );
}
