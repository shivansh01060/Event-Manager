import { Download, Search } from "lucide-react";
import { FeatureCard } from "@/components/home/feature-card";

const people = [["Elena Rostova", "General", "Checked in"], ["Marcus Chen", "VIP", "Confirmed"], ["David Kim", "Early bird", "Confirmed"]];

export function ExportCard({ className }: { className?: string }) {
  return (
    <FeatureCard id="export" className={className}>
      <p className="flex items-center gap-2 rounded-md border bg-white px-2 py-1.5 text-neutral-400"><Search className="size-3" />Search...</p>
      <div className="my-3">
        {[["Name", "Ticket", "Status"], ...people].map((r, i) => (
          <div key={r[0]} className={`grid grid-cols-[1.4fr_1fr_1fr] gap-2 border-b py-1.5 ${i === 0 ? "font-semibold" : ""}`}>{r.map((c) => <span key={c}>{c}</span>)}</div>
        ))}
      </div>
      <span className="flex items-center gap-1 self-start rounded-md bg-neutral-900 px-3 py-1.5 text-white"><Download className="size-3" />Export CSV</span>
    </FeatureCard>
  );
}
