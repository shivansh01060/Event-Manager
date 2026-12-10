"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { sendConfirmationEmail } from "@/lib/email";
import { formatDate, formatDateTime } from "@/lib/format";
import { loadPublishedEvent } from "@/lib/queries/public-event";
import { getRegistrationStatus } from "@/lib/registration-status";
import { checkInUrl, qrPng } from "@/lib/qr";
import {
  validateAnswers,
  type RegistrationActionState,
} from "@/lib/validations/registration";

const inputSchema = z.object({
  ticketId: z.string().uuid(),
  answers: z.record(z.string(), z.unknown()),
  website: z.string().optional(), // honeypot: real visitors never see or fill this field
});

// Messages raised by the database function register_for_event()
const DB_ERRORS: Record<string, string> = {
  EVENT_NOT_AVAILABLE: "This event is not available for registration.",
  REGISTRATIONS_CLOSED: "Registrations are closed for this event.",
  REGISTRATIONS_NOT_STARTED: "Registration has not opened yet.",
  INVALID_TICKET: "Please choose a ticket category.",
  EVENT_FULL: "Sorry, this event is full.",
  TICKET_SOLD_OUT:
    "Sorry, this ticket category has just sold out. Please choose another one.",
  ALREADY_REGISTERED:
    "This email address is already registered for this event.",
};

function mapDatabaseError(message: string): RegistrationActionState {
  const code = Object.keys(DB_ERRORS).find((c) => message.includes(c));
  if (!code) return { error: "Something went wrong. Please try again." };
  if (code === "ALREADY_REGISTERED")
    return { fieldErrors: { email: DB_ERRORS[code] } };
  if (code === "TICKET_SOLD_OUT" || code === "INVALID_TICKET")
    return { fieldErrors: { ticket: DB_ERRORS[code] } };
  return { error: DB_ERRORS[code] };
}

async function baseUrl(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return host ? `${proto}://${host}` : (process.env.NEXT_PUBLIC_APP_URL ?? "");
}

// Public action: anyone can call it, so it trusts NOTHING from the browser. It reloads the event,
// the ticket and the form from the database, validates every answer, and the database function
// makes the final seat and date decisions inside a lock.
export async function registerForEvent(
  slug: string,
  input: unknown,
): Promise<RegistrationActionState> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { error: "Please check the form and try again." };
  const { ticketId, answers, website } = parsed.data;
  if (website) return { error: "Something went wrong. Please try again." };

  const view = await loadPublishedEvent(slug);
  if (!view) return { error: "This event is not available." };
  const { event, tickets, fields, eventRemaining } = view;

  const status = getRegistrationStatus(event, tickets, eventRemaining);
  if (status.state !== "open") return { error: status.message };

  const ticket = tickets.find((t) => t.id === ticketId);
  if (!ticket) return { fieldErrors: { ticket: "Choose a ticket category." } };
  if (ticket.remaining <= 0)
    return { fieldErrors: { ticket: "This ticket category is sold out." } };

  const { data, errors } = validateAnswers(fields, answers);
  if (Object.keys(errors).length > 0) return { fieldErrors: errors };

  // registrations.name / .email / .phone are real columns (search, export, duplicate check)
  const name = typeof data.full_name === "string" ? data.full_name : "";
  const email = typeof data.email === "string" ? data.email.toLowerCase() : "";
  if (!name || !email) {
    return {
      error:
        "This registration form is not set up correctly. Please contact the organizer.",
    };
  }
  data.email = email;
  const phoneField = fields.find((f) => f.type === "phone");
  const phoneValue = phoneField ? data[phoneField.field_key] : undefined;
  const phone = typeof phoneValue === "string" ? phoneValue : null;

  // The service client calls the function, so direct calls from outside can be switched off
  // (see supabase/migrations/0002_lock_registration_function.sql). Server only.
  const { data: code, error } = await createServiceClient().rpc(
    "register_for_event",
    {
      p_event_id: event.id,
      p_ticket_id: ticketId,
      p_name: name,
      p_email: email,
      p_phone: phone,
      p_data: data,
    },
  );
  if (error) console.error("register_for_event failed:", error.message);
  if (error || typeof code !== "string")
    return mapDatabaseError(error?.message ?? "");

  const base = await baseUrl();
  // A QR failure must not block the confirmation: the email just goes out without it
  const ticketQr = await qrPng(checkInUrl(base, event.id, code)).catch(() => null);
  const when =
    formatDate(event.event_date) +
    (event.start_time && event.end_time
      ? `, ${formatDateTime(event.start_time)} – ${formatDateTime(event.end_time)}`
      : "");
  const emailSent = await sendConfirmationEmail({
    to: email,
    name,
    eventName: event.name,
    eventUrl: `${base}/event/${event.slug}`,
    registrationCode: code,
    ticketName: ticket.name,
    when,
    where:
      event.mode === "online" ? "Online" : event.venue || "To be announced",
    joinLink: event.mode === "online" ? event.online_link : null,
    organizerName: event.organizer_name,
    contactEmail: event.contact_email,
    qrPng: ticketQr,
  });

  revalidatePath("/dashboard");
  redirect(
    `/event/${event.slug}/registered?code=${encodeURIComponent(code)}${emailSent ? "" : "&mail=0"}`,
  );
}


