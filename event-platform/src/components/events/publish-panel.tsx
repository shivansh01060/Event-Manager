"use client";

import { useEffect, useState, useTransition } from "react";
import { publishEvent, setRegistrationsOpen, unpublishEvent } from "@/lib/actions/publishing";
import type { EventStatus } from "@/lib/queries/events";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/dashboard/status-badge";

type Props = {
  eventId: string;
  slug: string;
  status: EventStatus;
  registrationsOpen: boolean;
  blockers: string[]; // reasons the event cannot be published yet
};

const HELP: Record<EventStatus, string> = {
  draft: "Only you can see this event. Publish it to open the public page.",
  published: "Your event is live. Anyone with the link can view it.",
  unpublished: "The public page is hidden. Publish again to bring it back.",
  cancelled: "This event was cancelled.",
};

export function PublishPanel({ eventId, slug, status, registrationsOpen, blockers }: Props) {
  const [origin, setOrigin] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => setOrigin(window.location.origin), []);
  const publicUrl = `${origin}/event/${slug}`;

  function run(action: () => Promise<{ saved?: boolean; error?: string }>, success: string) {
    setMessage(null);
    startTransition(async () => {
      const res = await action();
      setMessage(res.error ? { ok: false, text: res.error } : { ok: true, text: success });
    });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setMessage({ ok: false, text: "Could not copy. Select the link and copy it manually." });
    }
  }

  const published = status === "published";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-3 text-lg">
          Publishing <StatusBadge status={status} />
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">{HELP[status]}</p>

        <div className="rounded-md bg-muted/50 p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Public link</p>
          <p className="break-all font-mono text-sm">{publicUrl}</p>
        </div>

        {!published && status !== "cancelled" && blockers.length > 0 && (
          <ul className="list-disc space-y-1 rounded-md border border-amber-300 bg-amber-50 p-3 pl-7 text-sm text-amber-900">
            {blockers.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {status !== "cancelled" &&
            (published ? (
              <Button type="button" variant="outline" disabled={pending} onClick={() => run(() => unpublishEvent(eventId), "Event unpublished.")}>
                Unpublish
              </Button>
            ) : (
              <Button type="button" disabled={pending || blockers.length > 0} onClick={() => run(() => publishEvent(eventId), "Event published.")}>
                {pending ? "Publishing..." : "Publish event"}
              </Button>
            ))}

          {published && (
            <>
              <Button asChild variant="outline">
                <a href={publicUrl} target="_blank" rel="noopener noreferrer">Open public page</a>
              </Button>
              <Button type="button" variant="outline" onClick={copy}>
                {copied ? "Copied!" : "Copy link"}
              </Button>
            </>
          )}

          {status !== "cancelled" && (
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() =>
                run(
                  () => setRegistrationsOpen(eventId, !registrationsOpen),
                  registrationsOpen ? "Registrations closed." : "Registrations reopened."
                )
              }
            >
              {registrationsOpen ? "Close registrations" : "Reopen registrations"}
            </Button>
          )}
        </div>

        {!registrationsOpen && status !== "cancelled" && (
          <p className="text-sm text-muted-foreground">Registrations are closed. Visitors can still read the page.</p>
        )}
        {message && (
          <p role={message.ok ? "status" : "alert"} className={message.ok ? "text-sm text-emerald-700" : "text-sm font-medium text-destructive"}>
            {message.text}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
