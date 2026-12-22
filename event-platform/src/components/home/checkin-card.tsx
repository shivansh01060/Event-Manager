import { CircleCheck } from "lucide-react";
import { FeatureCard } from "@/components/home/feature-card";

export function CheckinCard({ className }: { className?: string }) {
  return (
    <FeatureCard id="check-in" className={className}>
      <div className="mx-auto w-32 rounded-2xl border-4 border-neutral-900 bg-white p-3">
        {/* decorative pattern, not a scannable code */}
        <div className="grid grid-cols-9">
          {Array.from({ length: 81 }, (_, i) => <span key={i} className={`aspect-square ${(i * 7 + (i % 5) * 3) % 4 < 2 ? "bg-neutral-900" : ""}`} />)}
        </div>
      </div>
      <div className="-mt-3 rounded-lg border bg-white p-3 shadow-lg">
        <p className="font-semibold">Alex Rivera • VIP pass</p>
        <p className="mt-1 flex items-center gap-1 text-neutral-500"><CircleCheck className="size-3" />Checked in • 2m ago</p>
        <p className="mt-2 flex justify-between border-t pt-2"><span>412 / 600 in</span><span className="rounded border px-2">Undo</span></p>
      </div>
    </FeatureCard>
  );
}
