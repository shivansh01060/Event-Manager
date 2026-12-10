import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function EventNotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-bold">Event not found</h1>
      <p className="max-w-md text-muted-foreground">
        This event does not exist, or it is not published right now. Please check the link.
      </p>
      <Button asChild>
        <Link href="/">Go to home page</Link>
      </Button>
    </main>
  );
}
