// PATH: src/app/dashboard/events/[id]/participants/export/route.ts
import { getActiveOrgUser } from "@/lib/auth";
import { buildCsv } from "@/lib/csv";
import { formatIstSortable } from "@/lib/format";
import { getEventById } from "@/lib/queries/events";
import { getFormFields } from "@/lib/queries/form-fields";
import { getAllForExport, parseFilters } from "@/lib/queries/participants";
import { createClient } from "@/lib/supabase/server";

// Fields that already have their own column (they are copied out of the answers at registration time)
const OWN_COLUMN = new Set(["full_name", "email", "phone"]);

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  // Same checks as every page: logged in (otherwise redirected to /login), organization active,
  // and the event must belong to this organization.
  const user = await getActiveOrgUser(supabase);
  if (!user) return new Response("Your organization is not active.", { status: 403 });
  const event = await getEventById(supabase, user.id, id);
  if (!event) return new Response("Event not found.", { status: 404 });

  // Same filters as the participants page, read from the URL (cleaned by parseFilters)
  const filters = parseFilters(Object.fromEntries(new URL(request.url).searchParams));
  const [fields, rows] = await Promise.all([getFormFields(supabase, id), getAllForExport(supabase, id, filters)]);

  const fieldCols = fields.filter((f) => !OWN_COLUMN.has(f.field_key));
  const known = new Set(fields.map((f) => f.field_key));
  const removedKeys = [...new Set(rows.flatMap((r) => Object.keys(r.data)))].filter((k) => !known.has(k)).sort();

  const header = [
    "Registration ID",
    "Registered at (IST)",
    "Ticket",
    "Name",
    "Email",
    "Phone",
    ...fieldCols.map((f) => f.label),
    ...removedKeys.map((k) => `${k} (field removed)`),
  ];
  const body = rows.map((r) => [
    r.registration_code,
    formatIstSortable(r.created_at),
    r.ticket_name,
    r.name,
    r.email,
    r.phone ?? "",
    ...fieldCols.map((f) => r.data[f.field_key]),
    ...removedKeys.map((k) => r.data[k]),
  ]);

  return new Response(buildCsv(header, body), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.slug}-participants.csv"`, // slug is a-z, 0-9 and hyphens only
      "Cache-Control": "no-store", // personal data: never cache
    },
  });
}
