import { ChevronDown, Lock, Plus } from "lucide-react";
import { FeatureCard } from "@/components/home/feature-card";

const box = "mt-1 flex h-8 items-center justify-end rounded-md border bg-white px-2 text-neutral-400";

export function FormsCard({ className }: { className?: string }) {
  return (
    <FeatureCard id="forms" className={className}>
      <div className="grid grid-cols-2 gap-3 font-medium">
        <div>Full name<div className={box} /></div>
        <div>Email address<div className={box}><Lock className="size-3" /></div></div>
        <div>Ticket type<div className={box}><ChevronDown className="size-3" /></div></div>
        <div>Dietary needs<div className="mt-3 flex gap-3 font-normal">{["Vegetarian", "Vegan"].map((o) => <span key={o} className="flex items-center gap-1"><span className="size-3 rounded-sm border bg-white" />{o}</span>)}</div></div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <span className="flex items-center gap-2"><span className="flex h-4 w-7 justify-end rounded-full bg-neutral-900 p-0.5"><span className="size-3 rounded-full bg-white" /></span>Required field</span>
        <span className="flex items-center gap-1 rounded-md border border-dashed bg-white px-4 py-1.5 text-neutral-500"><Plus className="size-3" />Add form field</span>
      </div>
    </FeatureCard>
  );
}
