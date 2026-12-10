// PATH: src/app/dashboard/events/[id]/participants/page.tsx
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getEventById } from "@/lib/queries/events";
import { getTickets } from "@/lib/queries/tickets";
import {
  PAGE_SIZE,
  filtersToQuery,
  getParticipantStats,
  getParticipants,
  parseFilters,
} from "@/lib/queries/participants";
import { formatDate, formatDateTime } from "@/lib/format";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { shortDay } from "@/lib/chart-labels";
import { RegistrationsChart } from "@/components/charts/registrations-chart";
import { TicketChart } from "@/components/charts/ticket-chart";
import { CheckInChart } from "@/components/charts/check-in-chart";

export const metadata = { title: "Participants" };

const SELECT_CLASS =
  "h-9 w-full rounded-md border border-input bg-transparent px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-bold">{value}</p>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

export default async function ParticipantsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const event = await getEventById(supabase, user.id, id);
  if (!event) notFound();

  const filters = parseFilters(sp);
  const tickets = await getTickets(supabase, id);
  const [stats, list] = await Promise.all([
    getParticipantStats(supabase, event, tickets),
    getParticipants(supabase, id, filters),
  ]);

  const base = `/dashboard/events/${id}/participants`;
  const filtered = !!(filters.q || filters.ticket || filters.from || filters.to);
  const exportHref = `${base}/export${filtersToQuery(filters) ? `?${filtersToQuery(filters)}` : ""}`;
  const pageHref = (n: number) => {
    const qs = filtersToQuery(filters, n);
    return qs ? `${base}?${qs}` : base;
  };
  const firstShown = list.total === 0 ? 0 : (list.page - 1) * PAGE_SIZE + 1;
  const lastShown = Math.min(list.page * PAGE_SIZE, list.total);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Participants</h2>
          <p className="text-sm text-muted-foreground">
            {formatDate(event.event_date)} · {event.name}
            {event.status === "cancelled" && " · cancelled"}
          </p>
        </div>
        <Button asChild variant="outline">
          <a href={exportHref}>Export CSV{filtered ? " (filtered)" : ""}</a>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Registered" value={stats.total} />
        <Stat label="Seats left" value={stats.remaining} hint={`of ${stats.capacity} available`} />
        <Stat label="Ticket categories" value={stats.tickets.length} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Registrations, last 14 days</CardTitle>
          </CardHeader>
          <CardContent>
            <RegistrationsChart data={stats.byDay.map((d) => ({ label: shortDay(d.day), count: d.count }))} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Checked in</CardTitle>
          </CardHeader>
          <CardContent>
            <CheckInChart checkedIn={stats.checkedIn} total={stats.total} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-base">By ticket category</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.tickets.length === 0 ? (
              <p className="text-sm text-muted-foreground">No ticket categories yet. Add them in the Tickets tab.</p>
            ) : (
              <TicketChart data={stats.tickets.map((t) => ({ name: t.name, registered: t.registered, remaining: t.remaining }))} />
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          {/* A plain GET form: the filters live in the URL, so a filtered list can be bookmarked or shared */}
          <form method="get" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1.4fr_1fr_1fr_auto] lg:items-end">
            <FormField label="Search" htmlFor="q">
              <Input id="q" name="q" defaultValue={filters.q} maxLength={100} placeholder="Name, email or phone" />
            </FormField>
            <FormField label="Ticket" htmlFor="ticket">
              <select id="ticket" name="ticket" defaultValue={filters.ticket} className={SELECT_CLASS}>
                <option value="">All tickets</option>
                {tickets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Registered from" htmlFor="from">
              <Input id="from" name="from" type="date" defaultValue={filters.from} />
            </FormField>
            <FormField label="Registered to" htmlFor="to">
              <Input id="to" name="to" type="date" defaultValue={filters.to} />
            </FormField>
            <div className="flex gap-2">
              <Button type="submit">Apply</Button>
              <Button asChild variant="outline">
                <Link href={base}>Clear</Link>
              </Button>
            </div>
          </form>
          <p className="mt-2 text-xs text-muted-foreground">Dates are in Indian Standard Time. The export uses the same filters.</p>
        </CardContent>
      </Card>

      {list.total === 0 ? (
        <Card>
          <CardContent className="py-14 text-center">
            <h3 className="font-semibold">{filtered ? "No participants match these filters" : "No registrations yet"}</h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              {filtered
                ? "Try a different search or clear the filters."
                : "People who register on your public page will show up here."}
            </p>
            {filtered && (
              <Button asChild variant="outline" className="mt-4">
                <Link href={base}>Clear filters</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Showing {firstShown}–{lastShown} of {list.total}
          </p>
          <div className="overflow-x-auto rounded-lg border bg-background">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Registration ID</th>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Email</th>
                  <th className="px-3 py-2 font-medium">Phone</th>
                  <th className="px-3 py-2 font-medium">Ticket</th>
                  <th className="px-3 py-2 font-medium">Registered (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {list.rows.map((r) => (
                  <tr key={r.id} className="hover:bg-muted/30">
                    <td className="px-3 py-2 font-mono text-xs">{r.registration_code}</td>
                    <td className="px-3 py-2 font-medium">
                      <Link href={`${base}/${r.id}`} className="underline-offset-4 hover:underline">
                        {r.name}
                      </Link>
                    </td>
                    <td className="px-3 py-2">{r.email}</td>
                    <td className="px-3 py-2">{r.phone || "—"}</td>
                    <td className="px-3 py-2">{r.ticket_name}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-muted-foreground">{formatDateTime(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {list.totalPages > 1 && (
            <nav className="flex items-center justify-between gap-3" aria-label="Pagination">
              {list.page > 1 ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={pageHref(list.page - 1)}>← Previous</Link>
                </Button>
              ) : (
                <span />
              )}
              <span className="text-sm text-muted-foreground">
                Page {list.page} of {list.totalPages}
              </span>
              {list.page < list.totalPages ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={pageHref(list.page + 1)}>Next →</Link>
                </Button>
              ) : (
                <span />
              )}
            </nav>
          )}
        </div>
      )}
    </div>
  );
}


