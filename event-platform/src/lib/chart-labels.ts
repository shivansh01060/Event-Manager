// Formats a YYYY-MM-DD day as "12 Dec". Done on the server and passed to the charts,
// so server and browser render the same text (no hydration mismatch).
export function shortDay(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
}
