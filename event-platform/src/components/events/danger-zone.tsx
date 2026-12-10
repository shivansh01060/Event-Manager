"use client";

import { useState, useTransition } from "react";
import { cancelEvent, deleteEvent } from "@/lib/actions/event-lifecycle";
import type { EventStatus } from "@/lib/queries/events";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = { eventId: string; eventName: string; status: EventStatus };

export function DangerZone({ eventId, eventName, status }: Props) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function cancel() {
    setMessage(null);
    startTransition(async () => {
      const res = await cancelEvent(eventId);
      setConfirmCancel(false);
      setMessage(res.error ? { ok: false, text: res.error } : { ok: true, text: "Event cancelled." });
    });
  }

  function remove() {
    setMessage(null);
    startTransition(async () => {
      // On success the action redirects to the events list, so only a failure comes back here
      const res = await deleteEvent(eventId, typed);
      if (res?.error) setMessage({ ok: false, text: res.error });
    });
  }

  return (
    <div className="space-y-6">
      {status !== "cancelled" ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Cancel event</CardTitle>
            <CardDescription>
              Hides the public page and stops all new registrations. Your participants stay in the dashboard and can
              still be exported. A cancelled event cannot be reopened.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!confirmCancel ? (
              <Button type="button" variant="outline" onClick={() => setConfirmCancel(true)}>
                Cancel this event
              </Button>
            ) : (
              <div className="space-y-3 rounded-md border border-destructive/40 p-4">
                <p className="text-sm">Cancel “{eventName}”? This is final.</p>
                <div className="flex gap-2">
                  <Button type="button" variant="destructive" disabled={pending} onClick={cancel}>
                    {pending ? "Cancelling..." : "Yes, cancel event"}
                  </Button>
                  <Button type="button" variant="outline" disabled={pending} onClick={() => setConfirmCancel(false)}>
                    Keep event
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Cancelled</CardTitle>
            <CardDescription>This event was cancelled. Its public page is closed and registrations are stopped.</CardDescription>
          </CardHeader>
        </Card>
      )}

      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="text-lg text-destructive">Delete event</CardTitle>
          <CardDescription>
            Permanently removes the event, its landing page, tickets, registration form, every registration and the
            uploaded images. This cannot be undone. To keep your participant list, export it first.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="confirm-name">
              Type <span className="font-semibold">{eventName}</span> to confirm
            </Label>
            <Input id="confirm-name" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          </div>
          <Button type="button" variant="destructive" disabled={pending || typed.trim() !== eventName} onClick={remove}>
            {pending ? "Deleting..." : "Delete event permanently"}
          </Button>
        </CardContent>
      </Card>

      {message && (
        <p role={message.ok ? "status" : "alert"} className={message.ok ? "text-sm text-emerald-700" : "text-sm font-medium text-destructive"}>
          {message.text}
        </p>
      )}
    </div>
  );
}
