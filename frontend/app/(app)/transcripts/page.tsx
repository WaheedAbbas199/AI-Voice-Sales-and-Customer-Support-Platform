"use client";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { api, type Page } from "@/lib/api";
import { cn, fmtDate } from "@/lib/utils";
import { Input } from "@/components/ui/form";
import { Transcript } from "@/components/transcript";
import { Chip, Empty, PageHeader, Panel, Skeleton } from "@/components/ui/bits";

export default function Transcripts() {
  const [q, setQ] = useState(""); const [dq, setDq] = useState(""); const [sel, setSel] = useState<number | null>(null);
  useEffect(() => { const t = setTimeout(() => setDq(q), 300); return () => clearTimeout(t); }, [q]);
  const list = useQuery({ queryKey: ["calls", "transcripts", dq], queryFn: () => api<Page<any>>("/calls", { query: { q: dq, page_size: 50 } }) });
  useEffect(() => { if (sel === null && list.data?.items[0]) setSel(list.data.items[0].id); }, [list.data, sel]);
  const detail = useQuery({ queryKey: ["call", String(sel)], queryFn: () => api<any>(`/calls/${sel}`), enabled: sel !== null });
  return (
    <>
      <PageHeader title="Call transcripts" description="Read exactly what was said, with the intent, tools and sources the agent used for each reply." />
      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <Panel className="flex max-h-[70vh] flex-col">
          <div className="relative border-b border-line p-3"><Search className="pointer-events-none absolute h-4 w-4 text-muted" style={{ left: 22, top: 22 }} /><Input className="pl-8" placeholder="Search number or summary" aria-label="Search transcripts" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="min-h-0 flex-1 overflow-y-auto scroll-thin">
            {list.isLoading ? <div className="space-y-2 p-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div> : !list.data?.items.length ? <Empty title="No calls yet" /> :
              list.data.items.map((c) => (
                <button key={c.id} onClick={() => setSel(c.id)} className={cn("block w-full border-b border-line/70 px-4 py-3 text-left hover:bg-sunk/60", sel === c.id && "bg-brand/10")}>
                  <div className="flex items-center justify-between gap-2"><span className="truncate text-sm font-medium">{c.party_name}</span><Chip value={c.direction} /></div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted">{c.summary || "In progress"}</p><p className="mt-1 text-[11px] text-muted">{fmtDate(c.started_at)}</p></button>))}
          </div>
        </Panel>
        <Panel className="min-h-[300px]">{detail.data ? (<><div className="flex items-center justify-between border-b border-line px-4 py-2.5"><h2 className="text-sm font-semibold">{detail.data.party_name}</h2>{detail.data.lead_class && <Chip value={detail.data.lead_class} />}</div><Transcript messages={detail.data.messages} /></>) : <Empty title="Choose a call to read its transcript" />}</Panel>
      </div>
    </>
  );
}
