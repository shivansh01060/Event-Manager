import Link from "next/link";
import { EventForm } from "@/components/events/event-form";

export const metadata = { title: "Create event" };

export default function NewEventPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link href="/dashboard/events" className="text-sm text-muted-foreground hover:text-foreground">
          ← All events
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">Create event</h1>
        <p className="text-sm text-muted-foreground">
          Four quick steps. You can build the landing page and registration form afterwards.
        </p>
      </div>
      <EventForm mode="create" />
    </div>
  );
}
