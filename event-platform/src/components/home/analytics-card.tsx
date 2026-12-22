import { FeatureCard } from "@/components/home/feature-card";

export function AnalyticsCard({ className }: { className?: string }) {
  return (
    <FeatureCard id="analytics" className={className}>
      <p>Total registrations<b className="block text-base">1,420</b></p>
      <div className="mt-2 grid grid-cols-[2fr_1fr] gap-4">
        <div>
          <svg viewBox="0 0 200 80" className="w-full" fill="none"><path d="M0 74 C30 45 50 68 80 52 S120 55 145 32 S180 30 200 8" className="stroke-neutral-900" strokeWidth="2" /></svg>
          <p className="flex justify-between text-neutral-400">{["Mon", "Tue", "Wed", "Thu", "Fri"].map((d) => <span key={d}>{d}</span>)}</p>
        </div>
        <div className="space-y-2 border-l pl-3">
          {[["VIP", 80], ["General", 75], ["Student", 40]].map(([n, w]) => (
            <div key={n}>{n}<div className="h-1.5 rounded-full bg-neutral-200"><div className="h-full rounded-full bg-neutral-900" style={{ width: `${w}%` }} /></div></div>
          ))}
        </div>
      </div>
    </FeatureCard>
  );
}
