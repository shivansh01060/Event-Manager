import Link from "next/link";
import { Button } from "@/components/ui/button";

// Shown for unknown event ids AND for events that belong to another organization.
export default function EventNotFound() {
  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <h2 className="text-xl font-semibold">Event not found</h2>
      <p className="max-w-md text-sm text-muted-foreground">
        This event does not exist, or you do not have access to it.
      </p>
      <Button asChild>
        <Link href="/dashboard/events">Back to events</Link>
      </Button>
    </div>
  );
}
