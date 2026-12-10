"use client";

import { Button } from "@/components/ui/button";

type Props<T> = {
  items: T[];
  onChange: (items: T[]) => void;
  newItem: () => T;
  max: number;
  itemLabel: string; // "Speaker", "Question"...
  render: (item: T, index: number, update: (patch: Partial<T>) => void) => React.ReactNode;
};

// A list of repeated blocks (schedule items, speakers, FAQs...) with add, remove and up/down.
export function RepeatableList<T>({ items, onChange, newItem, max, itemLabel, render }: Props<T>) {
  const update = (i: number, patch: Partial<T>) => onChange(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const copy = [...items];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    onChange(copy);
  };

  return (
    <div className="space-y-3">
      {items.length === 0 && <p className="text-sm text-muted-foreground">No {itemLabel.toLowerCase()}s yet.</p>}
      {items.map((item, i) => (
        <div key={i} className="space-y-3 rounded-md border bg-background p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">
              {itemLabel} {i + 1}
            </span>
            <div className="flex gap-1">
              <Button type="button" variant="outline" size="sm" disabled={i === 0} aria-label={`Move ${itemLabel} up`} onClick={() => move(i, -1)}>
                ↑
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={i === items.length - 1} aria-label={`Move ${itemLabel} down`} onClick={() => move(i, 1)}>
                ↓
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => remove(i)}>
                Remove
              </Button>
            </div>
          </div>
          {render(item, i, (patch) => update(i, patch))}
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" disabled={items.length >= max} onClick={() => onChange([...items, newItem()])}>
        + Add {itemLabel.toLowerCase()}
      </Button>
    </div>
  );
}
