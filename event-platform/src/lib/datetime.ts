// <input type="datetime-local"> works with local time ("2026-12-10T10:00") but the database stores
// timestamptz. The conversion happens in the BROWSER so the organizer's own timezone is used
// (a server on Vercel runs in UTC and would shift the time by 5h30m for India).

const pad = (n: number) => String(n).padStart(2, "0");

// ISO string from the database -> value for a datetime-local input
export function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// datetime-local value -> ISO string ("" stays "", garbage becomes "invalid" so validation rejects it)
export function fromLocalInput(local: string): string {
  if (!local) return "";
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? "invalid" : d.toISOString();
}
