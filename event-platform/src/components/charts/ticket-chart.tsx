"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip } from "@/components/charts/chart-tooltip";

export type TicketPoint = { name: string; registered: number; remaining: number };

// Sold vs. still available, one bar per ticket category
export function TicketChart({ data }: { data: TicketPoint[] }) {
  const height = Math.max(120, data.length * 48 + 60);
  return (
    <div role="img" aria-label="Seats taken and seats left per ticket category" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 8, bottom: 0, left: 0 }} barSize={18}>
          <CartesianGrid horizontal={false} stroke="var(--border)" />
          <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
          <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" width={90} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)" }} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="registered" name="Taken" stackId="seats" fill="var(--primary)" radius={[4, 0, 0, 4]} />
          <Bar dataKey="remaining" name="Left" stackId="seats" fill="var(--muted)" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
