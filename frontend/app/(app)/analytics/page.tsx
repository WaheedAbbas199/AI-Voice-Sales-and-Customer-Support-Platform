"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { fmtDur } from "@/lib/utils";
import { Select } from "@/components/ui/form";
import { Bars, CallsChart, classTone } from "@/components/charts";
import { Chip, ErrorState, PageHeader, Panel, Skeleton, Stat } from "@/components/ui/bits";

export default function Analytics() {
  const [days, setDays] = useState("14");
  const q = useQuery({ queryKey: ["analytics", days], queryFn: () => api<any>("/analytics/overview", { query: { days } }) });
  if (q.isError) return <ErrorState message={(q.error as Error).message} retry={() => q.refetch()} />;
  const d = q.data;
  return (
    <>
      <PageHeader title="Analytics" description="Call volume, lead quality and how often the agent needed a person." actions={<Select className="w-auto" aria-label="Period" value={days} onChange={(e) => setDays(e.target.value)}><option value="7">Last 7 days</option><option value="14">Last 14 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></Select>} />
      {!d ? <Skeleton className="h-96" /> : (
        <div className="space-y-6">
          <Panel><div className="grid grid-cols-2 divide-x divide-line md:grid-cols-4">
            <Stat label="Total calls" value={d.totals.calls} sub={`${d.totals.simulated_calls} simulated`} /><Stat label="Answered" value={d.totals.answered} sub={`${d.totals.missed} missed`} />
            <Stat label="Average length" value={fmtDur(d.totals.avg_duration_seconds)} /><Stat label="Human handoff rate" value={`${d.totals.handoff_rate}%`} />
          </div></Panel>
          <Panel className="p-4"><h2 className="mb-3 text-sm font-semibold">Calls per day</h2><CallsChart data={d.series} /></Panel>
          <div className="grid gap-6 md:grid-cols-2">
            <Panel className="p-4"><h2 className="mb-4 text-sm font-semibold">Lead classes from calls</h2><Bars rows={["hot", "warm", "cold", "not_interested", "invalid"].filter((k) => d.lead_classes[k]).map((k) => ({ label: k, value: d.lead_classes[k], tone: classTone[k] }))} /></Panel>
            <Panel className="p-4"><h2 className="mb-4 text-sm font-semibold">Call outcomes</h2><Bars color="bg-inbound" rows={Object.entries(d.outcomes).sort((a: any, b: any) => b[1] - a[1]).map(([k, v]: any) => ({ label: k, value: v }))} /></Panel>
            <Panel className="p-4"><h2 className="mb-4 text-sm font-semibold">Lead pipeline now</h2><Bars color="bg-outbound" rows={Object.entries(d.pipeline).sort((a: any, b: any) => b[1] - a[1]).map(([k, v]: any) => ({ label: k, value: v }))} /></Panel>
            <Panel className="p-4"><h2 className="mb-4 text-sm font-semibold">Most discussed products</h2><Bars rows={d.top_products.map((p: any) => ({ label: p.name, value: p.mentions }))} /></Panel>
          </div>
          <Panel>
            <div className="border-b border-line px-4 py-2.5 text-sm font-semibold">Campaigns</div>
            {!d.campaigns.length ? <p className="p-6 text-sm text-muted">No campaigns yet.</p> : (
              <table className="w-full text-left text-sm"><thead><tr className="border-b border-line text-[13px] text-muted"><th className="px-4 py-2 font-medium">Campaign</th><th className="px-4 py-2 font-medium">Status</th><th className="px-4 py-2 font-medium">Calls</th><th className="px-4 py-2 font-medium">Hot</th><th className="px-4 py-2 font-medium">Warm</th></tr></thead>
                <tbody>{d.campaigns.map((c: any) => <tr key={c.id} className="border-b border-line/70 last:border-0"><td className="px-4 py-2.5"><Link className="font-medium text-brand hover:underline" href={`/campaigns/${c.id}`}>{c.name}</Link></td><td className="px-4 py-2.5"><Chip value={c.status} /></td><td className="px-4 py-2.5 tabular-nums">{c.calls}</td><td className="px-4 py-2.5 tabular-nums">{c.hot}</td><td className="px-4 py-2.5 tabular-nums">{c.warm}</td></tr>)}</tbody></table>)}
          </Panel>
          <p className="text-xs text-muted">The fact guard counts replies from a language model that contained a number not found in your product or document data. Those replies are replaced with the verified answer. It stays at zero when no model is connected.</p>
        </div>)}
    </>
  );
}
