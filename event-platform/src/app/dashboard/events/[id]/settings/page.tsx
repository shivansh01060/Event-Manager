// PATH: src/app/dashboard/events/[id]/settings/page.tsx
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getEventById } from "@/lib/queries/events";
import { DangerZone } from "@/components/events/danger-zone";

export const metadata = { title: "Event settings" };

export default async function EventSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const event = await getEventById(supabase, user.id, id);
  if (!event) notFound();

  return (
    <div className="max-w-3xl space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Event settings</h2>
        <p className="text-sm text-muted-foreground">Actions that end or remove this event.</p>
      </div>
      <DangerZone eventId={id} eventName={event.name} status={event.status} />
    </div>
  );
}
