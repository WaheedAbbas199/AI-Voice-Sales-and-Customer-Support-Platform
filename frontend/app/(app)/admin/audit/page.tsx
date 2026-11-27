"use client";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, type Page } from "@/lib/api";
import { fmtDate } from "@/lib/utils";
import { Input } from "@/components/ui/form";
import { Empty, ErrorState, PageHeader, Pagination, Panel, Skeleton } from "@/components/ui/bits";

export default function Audit() {
  const [q, setQ] = useState(""); const [dq, setDq] = useState(""); const [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => { setDq(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  const l = useQuery({ queryKey: ["audit", dq, page], queryFn: () => api<Page<any>>("/audit-logs", { query: { action: dq, page, page_size: 25 } }), placeholderData: (p) => p });
  return (
    <>
      <PageHeader title="Audit logs" description="Who changed what, and when. Sign-ins and every create, update and delete are recorded." />
      <Panel>
        <div className="border-b border-line p-3"><Input className="max-w-xs" placeholder="Filter by action, for example leads.create" aria-label="Filter by action" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {l.isError ? <ErrorState message={(l.error as Error).message} retry={() => l.refetch()} /> : l.isLoading ? <Skeleton className="m-4 h-48" /> : !l.data?.items.length ? <Empty title="No matching entries" /> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead><tr className="border-b border-line text-[13px] text-muted">{["When", "User", "Action", "Record", "IP"].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr></thead>
            <tbody>{l.data.items.map((a) => <tr key={a.id} className="border-b border-line/70 last:border-0"><td className="px-4 py-2 text-muted tabular-nums">{fmtDate(a.created_at)}</td><td className="px-4 py-2">{a.user_email || "System"}</td><td className="px-4 py-2 font-medium">{a.action}</td><td className="px-4 py-2 text-muted">{a.entity} {a.entity_id}</td><td className="px-4 py-2 text-muted tabular-nums">{a.ip}</td></tr>)}</tbody></table></div>)}
        {l.data && <Pagination page={page} pageSize={25} total={l.data.total} onPage={setPage} />}
      </Panel>
    </>
  );
}
