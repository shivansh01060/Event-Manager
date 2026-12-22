import { GripVertical, Plus } from "lucide-react";
import { FeatureCard } from "@/components/home/feature-card";

export function PageBuilderCard({ className }: { className?: string }) {
  return (
    <FeatureCard id="page-builder" className={className}>
      <div className="flex justify-end gap-2">
        <span className="rounded-md border bg-white px-3 py-1">Preview</span>
        <span className="rounded-md bg-neutral-900 px-3 py-1 text-white">Publish</span>
      </div>
      <div className="mx-auto mt-3 w-full max-w-sm space-y-2 rounded-lg border bg-white p-3">
        {["Hero banner", "Schedule", "Speakers"].map((s) => (
          <p key={s} className="flex items-center rounded border py-1.5 pl-1 font-medium"><GripVertical className="size-3 text-neutral-400" /><span className="flex-1 text-center">{s}</span></p>
        ))}
        <p className="flex items-center justify-center gap-1 rounded border border-dashed py-1.5 text-neutral-500"><Plus className="size-3" />Add section</p>
      </div>
    </FeatureCard>
  );
}
