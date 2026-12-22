import { Bell, CalendarDays, LayoutDashboard, LayoutTemplate, Plus, Search, Users } from "lucide-react";

// Static illustration with sample data
const panel = "rounded-lg border bg-white p-3";
const line = "M0 90 L30 70 L55 74 L85 38 L115 52 L150 20 L175 34 L200 6";

export function DashboardMock() {
  return (
    <div aria-hidden className="mx-auto max-w-4xl overflow-hidden rounded-xl border bg-white text-left text-xs text-neutral-900 shadow-2xl">
      <style>{`
        @keyframes draw { from { stroke-dashoffset: 1 } }
        @keyframes grow { from { transform: scaleY(0) } }
        .draw { stroke-dasharray: 1; animation: draw 1.8s ease-out both }
        .grow-up { transform-origin: bottom; animation: grow .8s ease-out both }
        @media (prefers-reduced-motion: reduce) { .draw, .grow-up { animation: none } }
      `}</style>
      <div className="flex gap-1.5 border-b px-4 py-3">
        {[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-neutral-300" />)}
        <span className="mx-auto h-3 w-1/3 rounded bg-neutral-100" />
      </div>
      <div className="flex">
        <div className="hidden w-40 shrink-0 space-y-1 border-r p-3 md:block">
          <p className="mb-4 font-semibold">Event Manager</p>
          {[[CalendarDays, "Events"], [LayoutDashboard, "Dashboard"], [Users, "Participants"], [LayoutTemplate, "Page builder"]].map(([Icon, label], i) => {
            const I = Icon as typeof Users;
            return (
              <p key={i} className={`flex items-center gap-2 rounded px-2 py-1.5 ${i === 0 ? "bg-neutral-100 font-medium" : "text-neutral-500"}`}>
                <I className="size-3.5" />{label as string}
              </p>
            );
          })}
        </div>
        <div className="min-w-0 flex-1 bg-neutral-50">
          <div className="flex items-center gap-2 border-b bg-white px-4 py-2 text-neutral-400">
            <Search className="size-3.5" />Search<Bell className="ml-auto size-3.5" />
          </div>
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">All events</p>
              <span className="flex items-center gap-1 rounded-md bg-neutral-900 px-2.5 py-1.5 text-white"><Plus className="size-3" />Add event</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className={panel}>
                <p className="mb-3 font-semibold">Registrations</p>
                <svg viewBox="0 0 200 100" className="h-24 w-full" fill="none">
                  <path d="M0 80 L40 56 L80 62 L130 30 L170 40 L200 48" className="stroke-neutral-300" strokeWidth="2" />
                  <path d={line} pathLength={1} className="draw stroke-neutral-900" strokeWidth="2" />
                </svg>
              </div>
              <div className={panel}>
                <p className="mb-3 font-semibold">Check-ins</p>
                <div className="flex h-24 items-end gap-1">
                  {[25, 18, 22, 16, 40, 30, 65, 48, 35, 42, 90, 55].map((h, i) => (
                    <span key={i} className={`grow-up flex-1 ${i % 2 ? "bg-neutral-400" : "bg-neutral-900"}`} style={{ height: `${h}%`, animationDelay: `${i * 0.05}s` }} />
                  ))}
                </div>
              </div>
              <div className={panel}>
                <p className="mb-3 font-semibold">Landing page builder</p>
                <div className="space-y-1.5 rounded border p-2">
                  <div className="h-10 rounded bg-neutral-200" />
                  <div className="h-2 w-2/3 rounded bg-neutral-200" />
                  <div className="grid grid-cols-2 gap-1.5"><div className="h-7 rounded bg-neutral-100" /><div className="h-7 rounded bg-neutral-100" /></div>
                </div>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
              <div className={panel}>
                <p className="mb-2 font-semibold">Participant list</p>
                {[["Asha Verma", "General", "Checked in"], ["Rahul Mehta", "VIP", "Checked in"], ["Neha Singh", "Early bird", "Registered"], ["Karan Patel", "General", "Registered"]].map((r) => (
                  <div key={r[0]} className="grid grid-cols-3 border-t py-2">
                    <span className="font-medium">{r[0]}</span><span className="text-neutral-500">{r[1]}</span><span className="text-right text-neutral-500">{r[2]}</span>
                  </div>
                ))}
              </div>
              <div className="grid gap-2">
                {[["12,450", "Registrations"], ["94%", "Attendance"], ["4", "Active events"]].map(([n, l]) => (
                  <div key={l} className={panel}><p className="text-lg font-semibold">{n}</p><p className="text-neutral-500">{l}</p></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
