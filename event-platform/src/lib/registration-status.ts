export type RegistrationState = "open" | "not_started" | "ended" | "closed" | "full" | "unavailable";
export type RegistrationStatus = { state: RegistrationState; message: string };

type EventWindow = {
  status: string;
  registrations_open: boolean;
  registration_start: string | null;
  registration_end: string | null;
};

// Dates are shown in Indian Standard Time (assumption documented in the README)
const ist = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }) + " IST";

// Decides what visitors see. The database function register_for_event() enforces the same rules
// when someone actually submits, so this is for display only.
export function getRegistrationStatus(
  event: EventWindow,
  tickets: { remaining: number }[],
  eventRemaining: number | null,
  opts: { ignoreStatus?: boolean; now?: Date } = {}
): RegistrationStatus {
  const now = opts.now ?? new Date();

  if (!opts.ignoreStatus && event.status !== "published") {
    return { state: "unavailable", message: "Registration is not open yet." };
  }
  if (tickets.length === 0) return { state: "unavailable", message: "Registration is not available yet." };
  if (!event.registrations_open) return { state: "closed", message: "Registrations are closed." };
  if (event.registration_start && now < new Date(event.registration_start)) {
    return { state: "not_started", message: `Registration opens on ${ist(event.registration_start)}.` };
  }
  if (event.registration_end && now > new Date(event.registration_end)) {
    return { state: "ended", message: "Registration has ended." };
  }
  if (eventRemaining === 0 || tickets.every((t) => t.remaining <= 0)) {
    return { state: "full", message: "Sold out. All seats are taken." };
  }
  return { state: "open", message: "Registration is open." };
}
