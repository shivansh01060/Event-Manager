import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import type { RecentRegistration } from "@/lib/queries/dashboard";

export function RecentRegistrations({ items }: { items: RecentRegistration[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Recent registrations</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No registrations yet. They will appear here once people sign up for your events.
          </p>
        ) : (
          <ul className="divide-y">
            {items.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{r.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {r.email} · {r.event_name}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xs font-mono">{r.registration_code}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(r.created_at)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
