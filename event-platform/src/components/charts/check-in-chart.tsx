"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ChartTooltip } from "@/components/charts/chart-tooltip";

// Donut of checked-in vs. not yet arrived, with the percentage in the middle
export function CheckInChart({ checkedIn, total }: { checkedIn: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((checkedIn / total) * 100);
  const data = [
    { name: "Checked in", value: checkedIn },
    { name: "Not yet", value: Math.max(total - checkedIn, 0) },
  ];
  return (
    <div className="relative h-[220px]" role="img" aria-label={`${checkedIn} of ${total} participants checked in (${pct}%)`}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Tooltip content={<ChartTooltip />} />
          <Pie data={total === 0 ? [{ name: "No registrations", value: 1 }] : data} dataKey="value" nameKey="name" innerRadius="65%" outerRadius="90%" strokeWidth={0} startAngle={90} endAngle={-270}>
            {total === 0 ? <Cell fill="var(--muted)" /> : [<Cell key="in" fill="#16a34a" />, <Cell key="out" fill="var(--muted)" />]}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold tabular-nums">{pct}%</span>
        <span className="text-xs text-muted-foreground">{checkedIn} of {total}</span>
      </div>
    </div>
  );
}
