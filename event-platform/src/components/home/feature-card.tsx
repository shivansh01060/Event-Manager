import { Check } from "lucide-react";
import { features } from "@/components/home/features";

// Shared frame: icon, heading, preview (children) and checklist
export function FeatureCard({ id, className = "", children }: { id: string; className?: string; children: React.ReactNode }) {
  const { icon: Icon, title, text, points } = features.find((f) => f.id === id)!;
  return (
    <article id={id} className={`flex min-w-0 scroll-mt-24 flex-col rounded-2xl border bg-white p-5 shadow-sm transition-colors hover:border-neutral-900 target:border-neutral-900 target:ring-1 target:ring-neutral-900 ${className}`}>
      <div className="flex gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg border"><Icon className="size-5" /></span>
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="text-sm text-muted-foreground">{text}</p>
        </div>
      </div>
      <div aria-hidden className="my-4 flex flex-1 flex-col justify-center overflow-hidden rounded-xl border bg-neutral-50 p-3 text-xs">{children}</div>
      <ul className="space-y-1 text-sm">
        {points.map((p) => <li key={p} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0" />{p}</li>)}
      </ul>
    </article>
  );
}
