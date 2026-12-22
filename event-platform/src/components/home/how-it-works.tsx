import { Calendar, Check, Code, Copy, Lock, MapPin, Plus, QrCode, Tag, Trash2 } from "lucide-react";

const input = "flex items-center gap-1.5 rounded border px-2 py-1";
const pill = "w-fit rounded-full border px-1.5";

function Step({ n, label, title, text, children }: { n: number; label: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <li className="flex min-w-0 flex-col rounded-xl border bg-white p-3 shadow-sm">
      <div className="px-2 pt-3">
        <p className="flex items-center gap-3 text-sm">
          <span className="grid size-7 place-items-center rounded-full bg-neutral-900 font-medium text-white">{n}</span>
          0{n} / {label}
        </p>
        <h3 className="mt-4 text-lg font-semibold">{title}</h3>
        <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>
      </div>
      <div aria-hidden className="relative mt-5 h-72 overflow-hidden rounded-lg border bg-neutral-50 p-4 text-[10px]">{children}</div>
    </li>
  );
}

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-16 border-y bg-neutral-50 px-4 py-20">
      <div className="mx-auto max-w-6xl">
        <p className="w-fit rounded-full border px-3 py-1 text-xs font-medium">HOW IT WORKS</p>
        <h2 className="mt-4 text-4xl font-semibold tracking-tight">How it works</h2>
        <p className="mt-3 max-w-md text-lg text-muted-foreground">From initial setup to guest check-in, manage every aspect of your event on a unified platform.</p>
        <ol className="mt-12 grid gap-5 lg:grid-cols-3">
          <Step n={1} label="CREATE" title="Create your event" text="Add the name, date and venue, then set up tickets.">
            <div className="space-y-2 rounded-lg border bg-white p-3 shadow-md">
              <p className="text-xs font-semibold">Event Creator</p>
              <p>Event name</p>
              <p className={input}>Global Design Summit 2025</p>
              <p className={input}><Calendar className="size-3" />Oct 14, 2025 • 9:00 AM EST</p>
              <p className={input}><MapPin className="size-3" />Metropolitan Pavilion, NY</p>
              <div className="divide-y rounded border">
                {[["Ticket tier", "Price", "Available"], ["General Admission", "$49", "450/500"], ["VIP Pass", "$149", "50"]].map(([a, b, c], i) => (
                  <div key={a} className="grid grid-cols-[1fr_2.2rem_3.2rem_2.8rem] items-center gap-1 px-2 py-1.5">
                    <span className="flex items-center gap-1">{i > 0 && <Tag className="size-2.5 shrink-0" />}{a}</span>
                    <span>{b}</span>
                    <span>{c}</span>
                    {i > 0 && (
                      <span className="flex items-center gap-1.5">
                        <span className="flex h-3 w-5 justify-end rounded-full bg-neutral-900 p-0.5"><span className="size-2 rounded-full bg-white" /></span>
                        <Trash2 className="size-3" />
                      </span>
                    )}
                  </div>
                ))}
                <p className="flex items-center justify-center gap-1 py-1.5"><Plus className="size-3" />Add ticket tier</p>
              </div>
            </div>
          </Step>

          <Step n={2} label="PUBLISH" title="Publish its page" text="Design the landing page and share the link.">
            <div className="h-full rounded-t-lg border bg-white shadow-md">
              <div className="flex items-center gap-2 border-b p-2">
                {[0, 1, 2].map((i) => <span key={i} className="size-1.5 rounded-full bg-neutral-400" />)}
                <span className="mx-auto flex items-center gap-1 rounded border px-3 py-0.5"><Lock className="size-2.5" />summit.event.co/2025</span>
                <span className={`${pill} flex items-center gap-1`}>Live<Check className="size-2.5" /></span>
              </div>
              <div className="p-3">
                <div className="flex items-center gap-2">
                  <span className="mr-auto h-4 w-9 border bg-neutral-100" />
                  {[0, 1, 2].map((i) => <span key={i} className="h-1 w-5 rounded bg-neutral-300" />)}
                  <span className="h-4 w-9 rounded bg-neutral-900" />
                </div>
                <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="mt-2 h-16 w-full border bg-neutral-100 stroke-neutral-300"><path d="M0 0L100 40M100 0L0 40" /></svg>
                <p className="mt-2 w-28 text-base leading-tight font-semibold">Global Design Summit</p>
                <div className="mt-2 h-1 w-28 rounded bg-neutral-300" />
                <div className="mt-1 h-1 w-24 rounded bg-neutral-300" />
                <p className="mt-2 w-fit rounded bg-neutral-900 px-2 py-1 text-white">Register Now</p>
              </div>
            </div>
            <div className="absolute top-40 right-2 w-36 space-y-2 rounded-lg border bg-white p-2.5 shadow-lg">
              <p className="text-xs font-semibold">Share Event</p>
              <p className={`${input} justify-between`}>event.co/s/summit-25<Copy className="size-3" /></p>
              <p className="flex items-center gap-1"><Code className="size-3" />Embed widget</p>
              <p className="border-t pt-2">Publish status: <b>Active</b></p>
            </div>
          </Step>

          <Step n={3} label="OPERATE" title="Welcome your guests" text="Watch registrations arrive and check people in.">
            <div className="rounded-lg border bg-white p-3 shadow-md">
              <p className="text-xs font-semibold">Check-in &amp; Registrations</p>
              <div className="my-2 grid grid-cols-2 gap-2">
                <div className="rounded border p-2">
                  <p>Total Attendees</p>
                  <p className="text-xs font-semibold">482 <span className="font-normal">/ 500</span></p>
                  <div className="mt-1 h-1 w-[96%] rounded bg-neutral-900" />
                </div>
                <div className="rounded border p-2">
                  <p>Checked In</p>
                  <div className="flex items-center justify-between">
                    <b className="text-xs">314</b>
                    <svg viewBox="0 0 40 16" className="h-4 w-10 stroke-neutral-900" fill="none" strokeWidth="1.5"><path d="M1 14C8 4 12 14 19 9S27 3 31 9L39 2" /></svg>
                  </div>
                  <div className="mt-1 h-1 w-[65%] rounded bg-neutral-900" />
                </div>
              </div>
              <div className="divide-y rounded border">
                {[["Name", "Type", "Status", "Ticket code"], ["Sarah Chen", "VIP", "Checked in ✓", "#TKT-4921"], ["David Miller", "General", "Checked in ✓", "#TKT-4912"], ["Elena Rostova", "General", "Pending", "#TKT-4821"]].map((r, i) => (
                  <div key={r[0]} className={`grid grid-cols-[1.4fr_1fr_1.4fr_1fr] items-center gap-1 px-1.5 py-1.5 text-[9px] ${i === 0 ? "font-semibold" : ""}`}>
                    <span>{r[0]}</span>
                    <span className={i ? pill : ""}>{r[1]}</span>
                    <span className={i ? `${pill} whitespace-nowrap` : ""}>{r[2]}</span>
                    <span>{r[3]}</span>
                  </div>
                ))}
                <div className="h-5" />
              </div>
            </div>
            <div className="absolute bottom-4 left-2 flex items-center gap-2 rounded-lg border bg-white p-2.5 shadow-lg">
              <QrCode className="size-7" />
              <div><p className="text-xs font-semibold">Scan Ticket</p><p className="text-neutral-500">Real-time activity log</p></div>
            </div>
          </Step>
        </ol>
      </div>
    </section>
  );
}
