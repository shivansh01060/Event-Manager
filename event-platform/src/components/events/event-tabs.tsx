"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function EventTabs({ eventId }: { eventId: string }) {
  const pathname = usePathname();
  const base = `/dashboard/events/${eventId}`;

  // Tabs without an href are built in later phases and shown as "soon"
  const tabs: { label: string; href?: string }[] = [
    { label: "Overview", href: base },
    { label: "Edit details", href: `${base}/edit` },
    { label: "Tickets", href: `${base}/tickets` },
    { label: "Registration form", href: `${base}/form` },
    { label: "Landing page", href: `${base}/landing` },
    { label: "Participants" },
  ];

  return (
    <nav className="-mx-4 overflow-x-auto border-b px-4" aria-label="Event sections">
      <ul className="flex min-w-max gap-1">
        {tabs.map((t) => {
          if (!t.href) {
            return (
              <li key={t.label} className="px-3 py-2 text-sm text-muted-foreground/60" title="Coming soon">
                {t.label} <span className="text-[10px] uppercase">soon</span>
              </li>
            );
          }
          const active = pathname === t.href;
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
