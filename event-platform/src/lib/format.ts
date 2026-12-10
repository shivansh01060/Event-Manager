// event_date comes from Postgres as "YYYY-MM-DD"; add a time part so it is not shifted by timezone.
export function formatDate(date: string | null): string {
  if (!date) return "Date not set";
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const TIME_ONLY = /^\d{2}:\d{2}(:\d{2})?$/;

// events.start_time / end_time are Postgres "time" values ("18:30:00"): a clock time, not a date.
// "18:30:00" -> "6:30 pm". No timezone conversion happens, the time is shown as the organizer typed it.
export function formatTime(time: string | null): string {
  if (!time || !TIME_ONLY.test(time)) return "";
  const [h, m] = time.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

// Accepts BOTH kinds of value the app passes in:
//  - a clock time ("18:30:00", event start/end)  -> shown as a time
//  - a full timestamp (registration time, ISO)   -> shown in Indian Standard Time on every server
// Before this fix a clock time went into new Date() and came out as "Invalid Date".
export function formatDateTime(value: string): string {
  if (TIME_ONLY.test(value)) return formatTime(value);
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// "2026-12-10 14:32" in IST. Used in the CSV export (sorts correctly and Excel reads it as text).
export function formatIstSortable(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }).slice(0, 16);
}

// "2026-12-10" for a timestamp, counted in IST (used to group registrations per day).
export function istDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}
