import { Plus } from "lucide-react";
import { FeatureCard } from "@/components/home/feature-card";

const tickets = [["Early bird", 150, 150], ["General admission", 284, 500], ["VIP pass", 45, 50]] as const;

export function TicketsCard({ className }: { className?: string }) {
  return (
    <FeatureCard id="tickets" className={className}>
      {tickets.map(([name, sold, total]) => (
        <div key={name} className="border-b py-3">
          <p className="flex justify-between gap-2"><b>{name}</b><span className="text-neutral-500">{sold === total ? "Sold out" : `${sold} / ${total}`}</span></p>
          <div className="mt-2 h-1.5 rounded-full bg-neutral-200"><div className="h-full rounded-full bg-neutral-900" style={{ width: `${(sold / total) * 100}%` }} /></div>
        </div>
      ))}
      <p className="flex items-center justify-center gap-1 pt-3 font-medium"><Plus className="size-3" />Create ticket category</p>
    </FeatureCard>
  );
}
