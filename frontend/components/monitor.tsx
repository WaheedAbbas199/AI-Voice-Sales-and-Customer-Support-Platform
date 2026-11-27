"use client";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Page } from "@/lib/api";
import { useLiveEvents } from "@/lib/live";
import { fmtDate, fmtDur } from "@/lib/utils";
import { CallConsole } from "./call-console";
import { LineBoard, type Lane } from "./line-board";
import { Chip, Empty, PageHeader, Panel, Pagination } from "./ui/bits";
import { useState } from "react";

export const toLane = (c: any): Lane => ({ id: c.id, party: c.party_name, number: c.party_number, direction: c.direction, started_at: c.started_at, simulation: c.is_simulation });

export function Monitor({ direction }: { direction: "inbound" | "outbound" }) {
  const qc = useQueryClient(); const [page, setPage] = useState(1);
  const active = useQuery({ queryKey: ["calls", "active"], queryFn: () => api<{ items: any[] }>("/calls/active"), refetchInterval: 8000 });
  const recent = useQuery({ queryKey: ["calls", direction, page], queryFn: () => api<Page<any>>("/calls", { query: { direction, page, page_size: 8 } }) });
  useLiveEvents(() => { qc.invalidateQueries({ queryKey: ["calls"] }); });
  const lanes = (active.data?.items ?? []).filter((c) => c.direction === direction).map(toLane);
  const inb = direction === "inbound";
  return (
    <>
      <PageHeader title={inb ? "Incoming calls" : "Outgoing calls"} description={inb ? "Customers call your number and the agent answers. Test the whole flow here before connecting a real phone provider." : "The agent calls leads from your CRM. Campaign calls respect consent, opt-outs, retries and calling hours."} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <CallConsole direction={direction} />
        <div className="space-y-6">
          <LineBoard lanes={lanes} size={4} title={inb ? "Incoming lines" : "Outgoing lines"} />
          <Panel>
            <div className="border-b border-line px-4 py-2.5 text-sm font-semibold">Recent {inb ? "incoming" : "outgoing"} calls</div>
            {!recent.data?.items.length ? <Empty title="No calls yet" hint="Start a test call and it appears here." /> : (
              <ul>{recent.data.items.map((c) => (
                <li key={c.id} className="border-b border-line/70 last:border-0"><Link href={`/calls/${c.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-sunk/60">
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{c.party_name}</p><p className="truncate text-xs text-muted">{c.summary || "No summary yet"}</p></div>
                  {c.lead_class && <Chip value={c.lead_class} />}<span className="w-24 text-right text-xs text-muted tabular-nums">{fmtDate(c.started_at)}<br />{fmtDur(c.duration_seconds)}</span></Link></li>
              ))}</ul>)}
            {recent.data && <Pagination page={page} pageSize={8} total={recent.data.total} onPage={setPage} />}
          </Panel>
        </div>
      </div>
    </>
  );
}
