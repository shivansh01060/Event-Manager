import { Badge } from "@/components/ui/badge";

const STYLES = {
  draft: { label: "Draft", variant: "secondary" },
  published: { label: "Published", variant: "default" },
  unpublished: { label: "Unpublished", variant: "outline" },
  cancelled: { label: "Cancelled", variant: "destructive" },
} as const;

export function StatusBadge({ status }: { status: keyof typeof STYLES }) {
  const s = STYLES[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}
