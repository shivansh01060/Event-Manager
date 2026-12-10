// Cells that start with one of these are run as formulas by Excel / Google Sheets.
// A visitor could type  =HYPERLINK("http://evil",...)  as their name and attack the organizer who opens
// the export ("CSV injection"). A leading apostrophe turns the cell into plain text.
const FORMULA_START = /^[=+\-@\t\r]/;

export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return String(value); // real numbers are safe, even negative ones
  let s = Array.isArray(value) ? value.join("; ") : String(value);
  if (FORMULA_START.test(s)) s = `'${s}`;
  // Quote the cell when it has a comma, quote or line break; a quote inside is written as ""
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// UTF-8 BOM first so Excel shows names like "Ananya Sharma" or "José" correctly. CRLF line ends per RFC 4180.
export function buildCsv(header: string[], rows: unknown[][]): string {
  const lines = [header, ...rows].map((r) => r.map(csvCell).join(","));
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}
