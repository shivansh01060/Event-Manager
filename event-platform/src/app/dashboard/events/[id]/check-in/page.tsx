import { notFound, redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getEventById } from "@/lib/queries/events";
import { formatDateTime } from "@/lib/format";
import { REGISTRATION_CODE } from "@/lib/qr";
import { setCheckIn } from "@/lib/actions/check-in";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Check-in" };

type Reg = {
  registration_code: string;
  name: string;
  email: string;
  checked_in_at: string | null;
  ticket_categories: { name: string } | { name: string }[] | null;
};

// Opened by scanning a ticket's QR code with a phone, or by typing the code in.
export default async function CheckInPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ code?: string; done?: string }>;
}) {
  const { id } = await params;
  const { code: raw, done } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const event = await getEventById(supabase, user.id, id);
  if (!event) notFound();

  const admin = createServiceClient();
  const code = (raw ?? "").trim().toUpperCase();
  let reg: Reg | null = null;
  if (REGISTRATION_CODE.test(code)) {
    const { data } = await admin
      .from("registrations")
      .select("registration_code,name,email,checked_in_at,ticket_categories(name)")
      .eq("event_id", id)
      .eq("registration_code", code)
      .maybeSingle();
    reg = data as Reg | null;
  }

  const [{ count: total }, { count: arrived }] = await Promise.all([
    admin.from("registrations").select("id", { count: "exact", head: true }).eq("event_id", id),
    admin.from("registrations").select("id", { count: "exact", head: true }).eq("event_id", id).not("checked_in_at", "is", null),
  ]);
  const ticket = Array.isArray(reg?.ticket_categories) ? reg?.ticket_categories[0] : reg?.ticket_categories;

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-xl font-semibold">Check-in</h2>
        <p className="text-sm text-muted-foreground">
          {arrived ?? 0} of {total ?? 0} checked in
        </p>
      </div>

      <form method="get" className="flex gap-2">
        <Input name="code" defaultValue={code} placeholder="REG-XXXXXXXX" aria-label="Registration ID" className="font-mono uppercase" />
        <Button type="submit" variant="outline">Look up</Button>
      </form>

      {code && !reg && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="font-medium text-destructive">No registration with ID {code} for this event.</p>
            <p className="mt-1 text-sm text-muted-foreground">Check the code, or make sure the ticket is for {event.name}.</p>
          </CardContent>
        </Card>
      )}

      {reg && (
        <Card className={reg.checked_in_at ? "border-green-600" : undefined}>
          <CardHeader>
            <CardTitle className="text-2xl">{reg.name}</CardTitle>
            <p className="font-mono text-sm text-muted-foreground">{reg.registration_code}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-muted-foreground">Ticket</dt><dd className="font-medium">{ticket?.name ?? "Unknown"}</dd></div>
              <div><dt className="text-muted-foreground">Email</dt><dd className="break-all font-medium">{reg.email}</dd></div>
            </dl>

            {reg.checked_in_at ? (
              <div className="space-y-3">
                <p className="rounded-md bg-green-50 px-4 py-3 font-medium text-green-800">
                  {done ? "Checked in. Welcome them in!" : `Already checked in at ${formatDateTime(reg.checked_in_at)}.`}
                </p>
                <form action={setCheckIn.bind(null, id, reg.registration_code, false)}>
                  <Button type="submit" variant="ghost" size="sm">Undo check-in</Button>
                </form>
              </div>
            ) : (
              <form action={setCheckIn.bind(null, id, reg.registration_code, true)}>
                <Button type="submit" size="lg" className="w-full">Check in {reg.name.split(" ")[0]}</Button>
              </form>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
