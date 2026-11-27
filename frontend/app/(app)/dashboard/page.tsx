"use client";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Page } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLiveEvents } from "@/lib/live";
import { fmtDate, fmtDur } from "@/lib/utils";
import { LineBoard } from "@/components/line-board";
import { toLane } from "@/components/monitor";
import { Bars, CallsChart, classTone } from "@/components/charts";
import { Chip, Empty, ErrorState, PageHeader, Panel, Skeleton, Stat } from "@/components/ui/bits";

export default function Dashboard() {
  const { user } = useAuth(); const qc = useQueryClient();
  const a = useQuery({ queryKey: ["analytics"], queryFn: () => api<any>("/analytics/overview"), refetchInterval: 30_000 });
  const active = useQuery({ queryKey: ["calls", "active"], queryFn: () => api<{ items: any[] }>("/calls/active"), refetchInterval: 8000 });
  const recent = useQuery({ queryKey: ["calls", "recent"], queryFn: () => api<Page<any>>("/calls", { query: { page_size: 6 } }) });
  useLiveEvents(() => { qc.invalidateQueries({ queryKey: ["calls"] }); qc.invalidateQueries({ queryKey: ["analytics"] }); });
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  if (a.isError) return <ErrorState message={(a.error as Error).message} retry={() => a.refetch()} />;
  const d = a.data; const t = d?.totals;
  return (
    <>
      <PageHeader title={`${greet}, ${user?.full_name.split(" ")[0]}`} description="What your agents are doing right now, and how the last two weeks went." />
      <LineBoard lanes={(active.data?.items ?? []).map(toLane)} size={6} />
      <Panel className="mt-6">
        {!d ? <div className="grid grid-cols-2 gap-4 p-5 md:grid-cols-5">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div> : (
          <div className="grid grid-cols-2 divide-x divide-line md:grid-cols-5 [&>*:nth-child(n+3)]:border-t md:[&>*:nth-child(n+3)]:border-t-0 [&>*]:border-line">
            <Stat label="Calls in 14 days" value={t.calls} sub={`${t.inbound} incoming, ${t.outbound} outgoing`} />
            <Stat label="Answered" value={t.answered} sub={`${t.missed} missed`} />
            <Stat label="Average length" value={fmtDur(t.avg_duration_seconds)} sub="minutes and seconds" />
            <Stat label="Hot leads" value={t.hot_leads} tone="text-danger" sub="ready for a human" />
            <Stat label="Handed to humans" value={`${t.handoff_rate}%`} sub={`${t.hallucination_guard_hits} replies blocked by the fact guard`} />
          </div>)}
      </Panel>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel className="p-4 lg:col-span-2"><h2 className="mb-3 text-sm font-semibold">Calls per day</h2>{d ? <CallsChart data={d.series} /> : <Skeleton className="h-56" />}</Panel>
        <Panel className="p-4"><h2 className="mb-4 text-sm font-semibold">How calls were classified</h2>{d && <Bars rows={["hot", "warm", "cold", "not_interested", "invalid"].filter((k) => d.lead_classes[k]).map((k) => ({ label: k, value: d.lead_classes[k], tone: classTone[k] }))} />}</Panel>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5"><h2 className="text-sm font-semibold">Latest calls</h2><Link href="/calls" className="text-sm text-brand hover:underline">See all calls</Link></div>
          {!recent.data?.items.length ? <Empty title="No calls yet" hint="Take a test call from Incoming calls to see it appear here." /> : (
            <ul>{recent.data.items.map((c) => (
              <li key={c.id} className="border-b border-line/70 last:border-0"><Link href={`/calls/${c.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-sunk/60">
                <Chip value={c.direction} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{c.party_name}</p><p className="truncate text-xs text-muted">{c.summary}</p></div>
                {c.lead_class && <Chip value={c.lead_class} />}<span className="hidden w-28 text-right text-xs text-muted sm:block">{fmtDate(c.started_at)}</span></Link></li>))}</ul>)}
        </Panel>
        <div className="space-y-6">
          <Panel className="p-4"><h2 className="mb-3 text-sm font-semibold">Needs your team</h2>
            {d && <ul className="divide-y divide-line/70 text-sm">{[["Open follow-ups", d.crm.open_followups, "/followups"], ["Open support cases", d.crm.open_cases, "/support-cases"], ["Open inquiries", d.crm.open_inquiries, "/inquiries"], ["Unread notifications", d.crm.unread_notifications, "/notifications"]].map(([l, n, h]: any) => (
              <li key={l}><Link href={h} className="flex items-center justify-between py-2 hover:text-brand"><span>{l}</span><span className="font-semibold tabular-nums">{n}</span></Link></li>))}</ul>}</Panel>
          <Panel className="p-4"><h2 className="mb-3 text-sm font-semibold">Most discussed products</h2>{d && <Bars rows={d.top_products.map((p: any) => ({ label: p.name, value: p.mentions }))} />}</Panel>
        </div>
      </div>
    </>
  );
}
