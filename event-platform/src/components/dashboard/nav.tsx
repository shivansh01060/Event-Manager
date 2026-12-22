"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Search } from "lucide-react";

export function DashboardNav({
  events,
}: {
  events: { id: string; name: string }[];
}) {
  const path = usePathname();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const tab = (on: boolean) =>
    `flex h-16 items-center gap-2 border-b-2 px-2 text-sm ${on ? "border-foreground font-medium" : "border-transparent text-muted-foreground"}`;

  return (
    <>
      <nav className="mr-auto flex gap-3">
        <Link href="/dashboard" className={tab(path === "/dashboard")}>
          Dashboard
        </Link>
        <Link
          href="/dashboard/events"
          className={tab(path.startsWith("/dashboard/events"))}
        >
          Events{" "}
          <span className="rounded-full bg-muted px-2 text-xs">
            {events.length}
          </span>
        </Link>
        {/* <Link href="/dashboard#analytics" className={tab(false)}>Analytics</Link> */}
      </nav>
      <form
        className="relative hidden w-60 lg:block"
        onSubmit={(e) => {
          e.preventDefault();
          const q = input.current!.value.trim().toLowerCase();
          const hit =
            q && events.find((ev) => ev.name.toLowerCase().includes(q));
          router.push(
            hit ? `/dashboard/events/${hit.id}` : "/dashboard/events",
          );
        }}
      >
        <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
        <input
          ref={input}
          list="event-names"
          aria-label="Search events"
          placeholder="Search..."
          className="h-9 w-full rounded-lg border pr-10 pl-9 text-sm"
        />
        <kbd className="absolute top-2 right-2 rounded border px-1 text-xs text-muted-foreground">
          ⌘K
        </kbd>
        <datalist id="event-names">
          {events.map((e) => (
            <option key={e.id} value={e.name} />
          ))}
        </datalist>
      </form>
    </>
  );
}
