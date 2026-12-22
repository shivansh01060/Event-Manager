"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { features } from "@/components/home/features";

export function FeatureMenu() {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="sm:relative"
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
    >
      <button type="button" aria-expanded={open} onClick={(e) => { e.currentTarget.focus(); setOpen(!open); }} className="flex items-center gap-1 py-2 text-sm text-muted-foreground hover:text-foreground">
        Features
        <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute inset-x-4 top-full grid max-h-[70vh] gap-1 overflow-y-auto rounded-xl border bg-white p-2 shadow-xl sm:inset-x-auto sm:left-0 sm:w-[34rem] sm:grid-cols-2">
          {features.map(({ id, icon: Icon, title, text }) => (
            <a key={id} href={`#${id}`} onClick={() => setOpen(false)} className="flex gap-3 rounded-lg p-3 hover:bg-neutral-100 focus-visible:bg-neutral-100">
              <Icon className="mt-0.5 size-5 shrink-0" />
              <span>
                <span className="block text-sm font-medium">{title}</span>
                <span className="block text-xs text-muted-foreground">{text}</span>
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
