"use client";

import { useState, useTransition } from "react";
import { createTicket, deleteTicket, updateTicket } from "@/lib/actions/tickets";
import { ticketSchema } from "@/lib/validations/tickets";
import type { FieldErrors } from "@/lib/validations/event";
import type { TicketCategory } from "@/lib/queries/tickets";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Draft = { name: string; description: string; quantity: string };
type Message = { ok: boolean; text: string } | null;

function check(draft: Draft): FieldErrors {
  const r = ticketSchema.safeParse(draft);
  return r.success ? {} : { ...r.error.flatten().fieldErrors };
}

function TicketFields({
  idPrefix,
  draft,
  errors,
  onChange,
}: {
  idPrefix: string;
  draft: Draft;
  errors: FieldErrors;
  onChange: (patch: Partial<Draft>) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
        <FormField label="Name" htmlFor={`${idPrefix}-name`} error={errors.name?.[0]}>
          <Input id={`${idPrefix}-name`} value={draft.name} onChange={(e) => onChange({ name: e.target.value })} placeholder="General, Student pass, VIP..." />
        </FormField>
        <FormField label="Seats" htmlFor={`${idPrefix}-qty`} error={errors.quantity?.[0]}>
          <Input id={`${idPrefix}-qty`} inputMode="numeric" value={draft.quantity} onChange={(e) => onChange({ quantity: e.target.value })} />
        </FormField>
      </div>
      <FormField label="Description (optional)" htmlFor={`${idPrefix}-desc`} error={errors.description?.[0]}>
        <Textarea id={`${idPrefix}-desc`} rows={2} value={draft.description} onChange={(e) => onChange({ description: e.target.value })} placeholder="Who is this ticket for?" />
      </FormField>
    </div>
  );
}

function TicketRow({ eventId, ticket }: { eventId: string; ticket: TicketCategory }) {
  const saved: Draft = { name: ticket.name, description: ticket.description ?? "", quantity: String(ticket.quantity) };
  const [draft, setDraft] = useState<Draft>(saved);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<Message>(null);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  const dirty = draft.name !== saved.name || draft.description !== saved.description || draft.quantity !== saved.quantity;
  const remaining = Math.max(ticket.quantity - ticket.registered, 0);

  function save() {
    const errs = check(draft);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    startTransition(async () => {
      const res = await updateTicket(eventId, ticket.id, draft);
      setErrors(res.fieldErrors ?? {});
      setMessage(res.error ? { ok: false, text: res.error } : res.saved ? { ok: true, text: "Saved." } : null);
    });
  }

  function remove() {
    startTransition(async () => {
      const res = await deleteTicket(eventId, ticket.id);
      if (res.error) {
        setMessage({ ok: false, text: res.error });
        setConfirming(false);
      }
    });
  }

  return (
    <li className="space-y-3 rounded-lg border bg-card p-4">
      <p className="text-xs text-muted-foreground">
        {ticket.registered} registered · {remaining} left
      </p>
      <TicketFields idPrefix={ticket.id} draft={draft} errors={errors} onChange={(p) => { setDraft((d) => ({ ...d, ...p })); setMessage(null); }} />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" disabled={!dirty || pending} onClick={save}>
          {pending && !confirming ? "Saving..." : "Save"}
        </Button>
        {confirming ? (
          <>
            <span className="text-sm">Delete this ticket category?</span>
            <Button type="button" size="sm" variant="destructive" disabled={pending} onClick={remove}>
              {pending ? "Deleting..." : "Yes, delete"}
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </>
        ) : (
          <Button type="button" size="sm" variant="outline" onClick={() => setConfirming(true)}>
            Delete
          </Button>
        )}
        {message && (
          <span role={message.ok ? "status" : "alert"} className={message.ok ? "text-sm text-emerald-700" : "text-sm font-medium text-destructive"}>
            {message.text}
          </span>
        )}
      </div>
    </li>
  );
}

function AddTicketForm({ eventId }: { eventId: string }) {
  const empty: Draft = { name: "", description: "", quantity: "" };
  const [draft, setDraft] = useState<Draft>(empty);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<Message>(null);
  const [pending, startTransition] = useTransition();

  function add() {
    const errs = check(draft);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    startTransition(async () => {
      const res = await createTicket(eventId, draft);
      setErrors(res.fieldErrors ?? {});
      if (res.saved) {
        setDraft(empty);
        setMessage({ ok: true, text: "Ticket category added." });
      } else {
        setMessage(res.error ? { ok: false, text: res.error } : null);
      }
    });
  }

  return (
    <div className="space-y-3 rounded-lg border border-dashed p-4">
      <h3 className="text-sm font-semibold">Add a ticket category</h3>
      <TicketFields idPrefix="new" draft={draft} errors={errors} onChange={(p) => { setDraft((d) => ({ ...d, ...p })); setMessage(null); }} />
      <div className="flex items-center gap-3">
        <Button type="button" disabled={pending} onClick={add}>
          {pending ? "Adding..." : "Add ticket category"}
        </Button>
        {message && (
          <span role={message.ok ? "status" : "alert"} className={message.ok ? "text-sm text-emerald-700" : "text-sm font-medium text-destructive"}>
            {message.text}
          </span>
        )}
      </div>
    </div>
  );
}

export function TicketManager({ eventId, tickets }: { eventId: string; tickets: TicketCategory[] }) {
  return (
    <div className="space-y-4">
      {tickets.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          No ticket categories yet. Add at least one, because visitors pick a ticket when they register.
        </p>
      ) : (
        <ul className="space-y-3">
          {tickets.map((t) => (
            <TicketRow key={t.id} eventId={eventId} ticket={t} />
          ))}
        </ul>
      )}
      <AddTicketForm eventId={eventId} />
    </div>
  );
}
