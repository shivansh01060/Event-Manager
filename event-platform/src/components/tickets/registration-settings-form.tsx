"use client";

import { useEffect, useState, useTransition } from "react";
import { saveRegistrationSettings } from "@/lib/actions/tickets";
import { fromLocalInput, toLocalInput } from "@/lib/datetime";
import { settingsSchema } from "@/lib/validations/tickets";
import type { FieldErrors } from "@/lib/validations/event";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = {
  eventId: string;
  start: string | null; // ISO strings from the database
  end: string | null;
  max: number | null;
};

export function RegistrationSettingsForm({ eventId, start, end, max }: Props) {
  const [opens, setOpens] = useState("");
  const [closes, setCloses] = useState("");
  const [limit, setLimit] = useState(max ? String(max) : "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  // Converting ISO -> local time happens after mount so the server (UTC) and browser never disagree
  useEffect(() => {
    setOpens(toLocalInput(start));
    setCloses(toLocalInput(end));
    setLimit(max ? String(max) : "");
  }, [start, end, max]);

  function save() {
    const input = {
      registration_start: fromLocalInput(opens),
      registration_end: fromLocalInput(closes),
      max_registrations: limit,
    };
    const check = settingsSchema.safeParse(input);
    if (!check.success) {
      setErrors({ ...check.error.flatten().fieldErrors });
      setMessage(null);
      return;
    }
    setErrors({});
    startTransition(async () => {
      const res = await saveRegistrationSettings(eventId, input);
      setErrors(res.fieldErrors ?? {});
      setMessage(res.error ? { ok: false, text: res.error } : res.saved ? { ok: true, text: "Settings saved." } : null);
    });
  }

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Registration opens" htmlFor="opens" error={errors.registration_start?.[0]} hint="Leave empty to open as soon as the event is published.">
          <Input id="opens" type="datetime-local" value={opens} onChange={(e) => setOpens(e.target.value)} />
        </FormField>
        <FormField label="Registration closes" htmlFor="closes" error={errors.registration_end?.[0]} hint="Leave empty to stay open until seats run out.">
          <Input id="closes" type="datetime-local" value={closes} onChange={(e) => setCloses(e.target.value)} />
        </FormField>
      </div>

      <FormField label="Maximum registrations for the whole event" htmlFor="limit" error={errors.max_registrations?.[0]} hint="Optional. Ticket quantities still apply on top of this.">
        <Input id="limit" inputMode="numeric" className="max-w-xs" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="No overall limit" />
      </FormField>

      {message && (
        <p role={message.ok ? "status" : "alert"} className={message.ok ? "text-sm text-emerald-700" : "text-sm font-medium text-destructive"}>
          {message.text}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save settings"}
      </Button>
    </form>
  );
}
