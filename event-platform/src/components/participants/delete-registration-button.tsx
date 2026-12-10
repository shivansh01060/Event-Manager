"use client";

import { useState, useTransition } from "react";
import { deleteRegistration } from "@/lib/actions/event-lifecycle";
import { Button } from "@/components/ui/button";

// Two steps on purpose: deleting a participant cannot be undone.
export function DeleteRegistrationButton({ eventId, registrationId }: { eventId: string; registrationId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function remove() {
    setError(null);
    startTransition(async () => {
      // On success the action redirects to the list, so only a failure comes back here
      const res = await deleteRegistration(eventId, registrationId);
      if (res?.error) {
        setError(res.error);
        setConfirming(false);
      }
    });
  }

  if (!confirming) {
    return (
      <div className="space-y-2">
        <Button type="button" variant="destructive" onClick={() => setConfirming(true)}>
          Delete registration
        </Button>
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-md border border-destructive/40 p-4">
      <p className="text-sm">
        Delete this registration? Their seat becomes free again. The person is not notified and this cannot be undone.
      </p>
      <div className="flex gap-2">
        <Button type="button" variant="destructive" disabled={pending} onClick={remove}>
          {pending ? "Deleting..." : "Yes, delete"}
        </Button>
        <Button type="button" variant="outline" disabled={pending} onClick={() => setConfirming(false)}>
          Keep it
        </Button>
      </div>
    </div>
  );
}
