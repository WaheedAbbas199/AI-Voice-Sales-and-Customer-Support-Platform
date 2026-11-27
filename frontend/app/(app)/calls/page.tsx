"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { api, type Page } from "@/lib/api";
import { fmtDate, fmtDur } from "@/lib/utils";
import { Input, Select } from "@/components/ui/form";
import { Chip, Empty, ErrorState, PageHeader, Pagination, Panel, Skeleton } from "@/components/ui/bits";

export default function Calls() {
  const campaign_id = useSearchParams().get("campaign") ?? "";
  const [q, setQ] = useState(""); const [dq, setDq] = useState(""); const [direction, setDirection] = useState(""); const [lead_class, setClass] = useState(""); const [outcome, setOutcome] = useState(""); const [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => { setDq(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  const list = useQuery({ queryKey: ["calls", "history", campaign_id, dq, direction, lead_class, outcome, page], queryFn: () => api<Page<any>>("/calls", { query: { q: dq, campaign_id, direction, lead_class, outcome, page, page_size: 20 } }), placeholderData: (p) => p });
  return (
    <>
      <PageHeader title="Call history" description="Every call, incoming and outgoing, with its outcome and the lead class the agent assigned." />
      <Panel>
        <div className="flex flex-wrap gap-2 border-b border-line p-3">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs"><Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted" /><Input className="pl-8" placeholder="Search number or summary" aria-label="Search calls" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Select className="w-auto" aria-label="Direction" value={direction} onChange={(e) => { setDirection(e.target.value); setPage(1); }}><option value="">Direction: all</option><option value="inbound">Incoming</option><option value="outbound">Outgoing</option></Select>
          <Select className="w-auto" aria-label="Lead class" value={lead_class} onChange={(e) => { setClass(e.target.value); setPage(1); }}><option value="">Lead class: all</option>{["hot", "warm", "cold", "not_interested", "invalid"].map((c) => <option key={c} value={c}>{c.replace("_", " ")}</option>)}</Select>
          <Select className="w-auto" aria-label="Outcome" value={outcome} onChange={(e) => { setOutcome(e.target.value); setPage(1); }}><option value="">Outcome: all</option>{["completed", "handoff", "callback_requested", "support_case", "opt_out", "not_interested", "no_answer", "wrong_number"].map((c) => <option key={c} value={c}>{c.replace(/_/g, " ")}</option>)}</Select>
        </div>
        {list.isError ? <ErrorState message={(list.error as Error).message} retry={() => list.refetch()} /> : list.isLoading ? <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          : !list.data?.items.length ? <Empty title="No calls match" hint="Place a test call from the Incoming calls or Outgoing calls page." /> : (
          <div className="overflow-x-auto scroll-thin"><table className="w-full min-w-[760px] text-left text-sm">
            <thead><tr className="border-b border-line text-[13px] text-muted">{["Caller", "Direction", "Outcome", "Lead class", "Duration", "Started"].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr></thead>
            <tbody>{list.data.items.map((c) => (
              <tr key={c.id} className="border-b border-line/70 last:border-0 hover:bg-sunk/60">
                <td className="px-4 py-2.5"><Link href={`/calls/${c.id}`} className="font-medium text-brand hover:underline">{c.party_name}</Link><p className="text-xs text-muted tabular-nums">{c.party_number}</p></td>
                <td className="px-4 py-2.5"><div className="flex items-center gap-1.5"><Chip value={c.direction} />{c.is_simulation && <Chip value="simulation" label="Simulated" />}</div></td>
                <td className="px-4 py-2.5 capitalize">{(c.outcome || c.status).replace(/_/g, " ")}</td>
                <td className="px-4 py-2.5">{c.lead_class ? <Chip value={c.lead_class} /> : <span className="text-muted">None</span>}</td>
                <td className="px-4 py-2.5 tabular-nums">{fmtDur(c.duration_seconds)}</td><td className="px-4 py-2.5 text-muted">{fmtDate(c.started_at)}</td></tr>))}</tbody></table></div>)}
        {list.data && <Pagination page={page} pageSize={20} total={list.data.total} onPage={setPage} />}
      </Panel>
    </>
  );
}
