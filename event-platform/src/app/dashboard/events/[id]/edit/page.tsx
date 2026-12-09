import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getEventById } from "@/lib/queries/events";
import { EventForm } from "@/components/events/event-form";

export const metadata = { title: "Edit event" };

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const event = await getEventById(supabase, user.id, id);
  if (!event) notFound();

  return (
    <div className="max-w-2xl">
      <EventForm mode="edit" event={event} />
    </div>
  );
}
