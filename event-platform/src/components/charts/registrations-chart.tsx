"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip } from "@/components/charts/chart-tooltip";

export type DayPoint = { label: string; count: number };

// Registrations per day. Labels arrive pre-formatted from the server.
export function RegistrationsChart({ data, height = 220 }: { data: DayPoint[]; height?: number }) {
  const total = data.reduce((s, d) => s + d.count, 0);
  return (
    <div role="img" aria-label={`Registrations per day: ${total} in total over ${data.length} days`} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
          <defs>
            <linearGradient id="regFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" minTickGap={24} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" width={40} />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--border)" }} />
          <Area type="monotone" dataKey="count" name="Registrations" stroke="var(--primary)" strokeWidth={2} fill="url(#regFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
