"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, Calendar, CircleCheck, Clock, CreditCard, House, Search, Settings, UserPlus, Users } from "lucide-react";

// All names and figures are sample data
type Variant = "login" | "signup";
const card = "rise rounded-lg border bg-white p-3 shadow-sm";
const delay = (s: number) => ({ animationDelay: `${s}s` });

function Count({ to }: { to: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / 1400, 1);
      setN(Math.round(to * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return <span className="tabular-nums">{n.toLocaleString("en-US")}</span>;
}

function Line({ d, className = "" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 200 80" preserveAspectRatio="none" className={className} fill="none" aria-hidden>
      <path d={`${d} V80 H0 Z`} className="rise fill-neutral-100" style={delay(0.8)} />
      <path d={d} pathLength={1} className="draw stroke-neutral-900" strokeWidth="2" />
    </svg>
  );
}

function Avatars() {
  return (
    <span className="flex -space-x-1.5">
      {["AV", "RM", "NS", "KP"].map((a, i) => (
        <span key={a} className="rise grid size-6 place-items-center rounded-full border-2 border-white bg-neutral-700 text-[8px] text-white" style={delay(0.4 + i * 0.12)}>{a}</span>
      ))}
    </span>
  );
}

// Login mockup: four floating cards
function Cards() {
  return (
    <div className="grid h-full grid-cols-2 content-center gap-3">
      <div className="space-y-3">
        <div className={card}>
          <p className="text-sm font-semibold">Global Tech Summit 2025</p>
          <p className="mt-1 inline-block rounded-full border px-2 text-[10px]">Active • June 12-14</p>
          <div className="mt-3 flex items-end justify-between">
            <div>
              <p className="text-sm font-semibold"><Count to={1842} /> Registered</p>
              <p className="text-[10px] text-neutral-500">+14.2% from last week</p>
            </div>
            <Line d="M0 70 C30 30 50 75 80 50 S130 55 150 30 S180 45 200 8" className="h-9 w-20" />
          </div>
        </div>
        <div className={card} style={delay(0.15)}>
          <p className="mb-2 font-semibold">Schedule Highlights</p>
          {["09:00 AM — Opening Keynote", "11:30 AM — Panel: Future of Events", "02:00 PM — Networking Session"].map((t, i) => (
            <p key={t} className="rise mt-1.5 rounded bg-neutral-100 px-2 py-1.5 text-[10px]" style={delay(0.3 + i * 0.2)}>{t}</p>
          ))}
        </div>
      </div>
      <div className="space-y-3">
        <div className={card} style={delay(0.3)}>
          <p className="font-semibold">Registration Velocity</p>
          <p className="mt-1 text-[10px] text-neutral-500">Total Attendees: <b className="text-neutral-900"><Count to={4820} /></b></p>
          <p className="text-[10px] text-neutral-500">Check-ins: <b className="text-neutral-900"><Count to={3140} /></b></p>
          <div className="relative mt-3 h-28">
            <div className="absolute inset-0 flex items-end gap-1">
              {[8, 14, 11, 22, 18, 34, 26, 45, 38, 30, 52, 70].map((h, i) => (
                <span key={i} className="grow-up flex-1 bg-neutral-200" style={{ height: `${h}%`, ...delay(i * 0.06) }} />
              ))}
            </div>
            <Line d="M0 74 L30 58 L65 62 L90 40 L120 48 L145 22 L170 30 L200 4" className="relative h-full w-full [&>path:first-child]:hidden" />
          </div>
        </div>
        <div className={`${card} flex items-center gap-2 text-[10px]`} style={delay(0.45)}>
          <Avatars /> +128 checked in today
        </div>
      </div>
    </div>
  );
}

// Sign up mockup: a full dashboard
function Dashboard() {
  return (
    <div className="grid h-full grid-cols-[1.9fr_1fr] gap-2">
      <div className="space-y-2">
        <div className={card}>
          <p className="text-sm font-semibold">Global Tech Summit 2025</p>
          <p className="text-[10px] text-neutral-500">Oct 14-16 • San Francisco</p>
          <div className="mt-2 flex items-center justify-between text-[10px] font-semibold">
            <span><Count to={2480} /> Registered</span>
            <Avatars />
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-neutral-200">
            <div className="fill h-full w-2/3 rounded-full bg-neutral-900" />
          </div>
        </div>
        <div className={card} style={delay(0.15)}>
          <p className="text-[10px] text-neutral-500">Total Registrations</p>
          <p className="text-lg font-semibold"><Count to={14820} /> <span className="text-[10px] font-normal text-neutral-500">(+18.4%)</span></p>
          <Line d="M0 68 L30 52 L58 62 L86 40 L114 52 L142 22 L170 38 L200 6" className="h-16 w-full" />
          <div className="mt-2 grid grid-cols-2 border-t pt-2 text-[10px] text-neutral-500">
            <p>Revenue<b className="block text-sm text-neutral-900">$428.5K</b></p>
            <p>Active Attendees<b className="block text-sm text-neutral-900"><Count to={1240} /></b></p>
          </div>
        </div>
      </div>
      <div className="space-y-2">
        <div className={card} style={delay(0.3)}>
          <p className="text-center text-[10px] font-semibold">October 2025</p>
          <div className="mt-2 grid grid-cols-7 gap-y-1 text-center text-[9px]">
            {Array.from({ length: 34 }, (_, i) => i - 2).map((d) => (
              <span key={d} className={d >= 14 && d <= 16 ? "rounded bg-neutral-900 text-white" : ""}>{d > 0 ? d : ""}</span>
            ))}
          </div>
          <p className="mt-2 text-[9px]"><b>Keynote:</b> 09:30 AM</p>
        </div>
        <div className={`${card} space-y-2 text-[9px]`} style={delay(0.45)}>
          {[[CircleCheck, "Check-in Desk Open"], [CreditCard, "Badge Printing Active"], [Calendar, "Schedule Published"]].map(([Icon, t], i) => {
            const I = Icon as typeof Calendar;
            return <p key={i} className="flex items-center gap-1.5"><I className="size-3" />{t as string}</p>;
          })}
        </div>
      </div>
    </div>
  );
}

const rows = (items: string[]) => (
  <ul className="space-y-2">
    {items.map((t, i) => (
      <li key={t} className="rise rounded-md bg-neutral-100 px-3 py-2.5" style={{ animationDelay: `${i * 0.15}s` }}>
        {t}
      </li>
    ))}
  </ul>
);

// A small event page assembling itself, block by block
function PageBuilder() {
  return (
    <div className="space-y-2 rounded-lg border p-3">
      <div className="rise rounded-md bg-neutral-900 px-4 py-5 text-white">
        <p className="text-lg font-semibold">Global Tech Summit</p>
        <span className="mt-2 inline-block rounded bg-white px-3 py-1 text-xs font-medium text-neutral-900">Register now</span>
      </div>
      {["About the event", "Schedule", "Speakers"].map((t, i) => (
        <div key={t} className="rise rounded-md border border-dashed px-3 py-2" style={{ animationDelay: `${(i + 1) * 0.35}s` }}>
          {t}
        </div>
      ))}
    </div>
  );
}

// To add your own graph, add an entry here
const slides = (variant: Variant) => [
  { title: "Analytics", body: variant === "login" ? <Cards /> : <Dashboard /> },
  { title: "Custom event pages", body: <PageBuilder /> },
  { title: "Registration forms", body: rows(["Full name", "Email address", "T-shirt size", "Add your own field"]) },
  { title: "Ticket categories", body: rows(["Early bird: 120 of 150 sold", "General: 640 of 900 sold", "VIP: 38 of 50 sold"]) },
  { title: "Check-in", body: rows(["Asha Verma checked in", "Rahul Mehta checked in", "Neha Singh checked in"]) },
];

export function PreviewPanel({ variant }: { variant: Variant }) {
  const list = slides(variant);
  const box = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  // The preview is drawn 540px wide, then scaled to fit the panel width and screen height
  useEffect(() => {
    const fit = () => {
      if (!box.current) return;
      // 300px is kept for the logo, headline and spacing; 440px is the preview's own height
      setZoom(Math.max(0.5, Math.min(box.current.clientWidth / 540, (window.innerHeight - 300) / 440, 1.15)));
    };
    const observer = new ResizeObserver(fit);
    if (box.current) observer.observe(box.current);
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => setActive((active + 1) % list.length), 4500);
    return () => clearTimeout(id);
  }, [active, paused, list.length]);

  return (
    <div
      ref={box}
      className="w-full"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="mx-auto w-[540px]" style={{ zoom }}>
      <style>{`
        @keyframes rise { from { opacity: 0; transform: translateY(8px) } }
        @keyframes draw { from { stroke-dashoffset: 1 } }
        @keyframes grow { from { transform: scaleY(0) } }
        @keyframes fill { from { width: 0 } }
        .fill { animation: fill 1.4s ease-out both }
        @keyframes float { 50% { transform: translateY(-8px) } }
        .rise { animation: rise .5s ease-out both }
        .draw { stroke-dasharray: 1; animation: draw 1.6s ease-out both }
        .grow-up { transform-origin: bottom; animation: grow .7s ease-out both }
        .float { animation: float 7s ease-in-out infinite }
        @media (prefers-reduced-motion: reduce) { .rise, .draw, .float, .grow-up, .fill { animation: none } }
      `}</style>
      <div className="float overflow-hidden rounded-xl border bg-white text-xs text-neutral-900 shadow-xl">
        <div className="flex gap-1.5 border-b px-3 py-2" aria-hidden>
          {[0, 1, 2].map((i) => <span key={i} className="size-2 rounded-full bg-neutral-300" />)}
        </div>
        <div className="flex">
        <div className="flex w-10 flex-col items-center gap-4 border-r py-3 text-neutral-600" aria-hidden>
          {[House, Clock, Users, Calendar].map((I, i) => <I key={i} className="size-3.5" />)}
          <Settings className="mt-auto size-3.5" />
          <UserPlus className="size-3.5" />
        </div>
        <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 border-b px-3 py-2 text-[10px]">
          <span className="text-neutral-500">Dashboard /</span> <b>{list[active].title}</b>
          <span className="ml-auto flex w-28 items-center gap-1 rounded border px-2 py-0.5 text-neutral-400"><Search className="size-3" />Search</span>
          <Bell className="size-3.5" />
        </div>
        <div className="flex transition-transform duration-700 ease-in-out motion-reduce:transition-none" style={{ transform: `translateX(-${active * 100}%)` }}>
          {list.map((s, i) => (
            <div key={s.title} inert={i !== active} className="h-84 w-full shrink-0 bg-neutral-50 p-3">
              {/* key change replays the animations each time the slide appears */}
              <div className="h-full" key={i === active ? "on" : "off"}>{s.body}</div>
            </div>
          ))}
        </div>
      </div>
        </div>
      </div>
      <div className="mt-5 flex items-center gap-2">
        {list.map((s, i) => (
          <button key={s.title} type="button" aria-label={`Show ${s.title}`} aria-current={i === active} onClick={() => setActive(i)} className="py-2">
            <span className={`block h-1.5 rounded-full transition-all ${i === active ? "w-8 bg-neutral-900" : "w-4 bg-neutral-300"}`} />
          </button>
        ))}
        <span className="ml-auto text-xs text-neutral-500">Sample data</span>
      </div>
      </div>
    </div>
  );
}
