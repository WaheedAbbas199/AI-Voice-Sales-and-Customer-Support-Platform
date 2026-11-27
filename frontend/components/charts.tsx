"use client";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const tick = { fontSize: 11, fill: "rgb(var(--muted))" };
export function CallsChart({ data }: { data: { date: string; inbound: number; outbound: number }[] }) {
  return (
    <div className="h-56 w-full" role="img" aria-label="Calls per day, incoming and outgoing">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ left: -18, right: 6, top: 6 }}>
          <CartesianGrid stroke="rgb(var(--line))" strokeDasharray="3 4" vertical={false} />
          <XAxis dataKey="date" tick={tick} tickFormatter={(d) => new Date(d).toLocaleDateString("en-PK", { day: "numeric", month: "short" })} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
          <YAxis tick={tick} allowDecimals={false} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={{ background: "rgb(var(--panel))", border: "1px solid rgb(var(--line))", borderRadius: 8, fontSize: 12 }} labelFormatter={(d) => new Date(d).toLocaleDateString("en-PK", { weekday: "short", day: "numeric", month: "short" })} />
          <Area type="monotone" dataKey="inbound" name="Incoming" stackId="1" stroke="rgb(var(--inbound))" fill="rgb(var(--inbound))" fillOpacity={0.22} strokeWidth={2} />
          <Area type="monotone" dataKey="outbound" name="Outgoing" stackId="1" stroke="rgb(var(--outbound))" fill="rgb(var(--outbound))" fillOpacity={0.22} strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Bars({ rows, color = "bg-brand" }: { rows: { label: string; value: number; tone?: string }[]; color?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="py-6 text-center text-sm text-muted">Nothing to show yet</p>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[110px_1fr_36px] items-center gap-3 text-sm">
          <span className="truncate capitalize text-muted">{r.label.replace(/_/g, " ")}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-sunk"><span className={`block h-full rounded-full ${r.tone ?? color}`} style={{ width: `${(r.value / max) * 100}%` }} /></span>
          <span className="text-right tabular-nums">{r.value}</span>
        </li>
      ))}
    </ul>
  );
}
export const classTone: Record<string, string> = { hot: "bg-danger", warm: "bg-live", cold: "bg-cold", not_interested: "bg-muted", invalid: "bg-muted" };
