"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function EventTabs({ eventId }: { eventId: string }) {
  const pathname = usePathname();
  const base = `/dashboard/events/${eventId}`;

  const tabs: { label: string; href: string }[] = [
    { label: "Overview", href: base },
    { label: "Edit details", href: `${base}/edit` },
    { label: "Tickets", href: `${base}/tickets` },
    { label: "Registration form", href: `${base}/form` },
    { label: "Landing page", href: `${base}/landing` },
    { label: "Participants", href: `${base}/participants` },
    { label: "Check-in", href: `${base}/check-in` },
    { label: "Settings", href: `${base}/settings` },
  ];

  return (
    <nav className="-mx-4 overflow-x-auto border-b px-4" aria-label="Event sections">
      <ul className="flex min-w-max gap-1">
        {tabs.map((t) => {
          // "Participants" stays highlighted on its sub-pages (a participant's detail page)
          const active = t.href === base ? pathname === base : pathname === t.href || pathname.startsWith(`${t.href}/`);
          return (
            <li key={t.label}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block border-b-2 px-3 py-2 text-sm font-medium",
                  active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}



