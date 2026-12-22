"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type Point = { label: string; count: number; detail: string };

export function TrendChart({ data }: { data: Point[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data} margin={{ left: -24, right: 8, top: 8 }}>
        <CartesianGrid stroke="#e5e5e5" />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} tickLine={false} minTickGap={24} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
        <Tooltip
          cursor={{ stroke: "#737373", strokeDasharray: "4 4" }}
          content={({ active, payload }) => {
            const p = payload?.[0]?.payload as Point | undefined;
            return active && p ? (
              <div className="rounded-lg border bg-white p-3 text-xs shadow-lg">
                <p className="text-sm font-semibold">{p.label}: {p.count} sign-ups</p>
                <p className="text-muted-foreground">{p.detail}</p>
              </div>
            ) : null;
          }}
        />
        <Area type="monotone" dataKey="count" stroke="#171717" strokeWidth={2} fill="#f5f5f5" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
