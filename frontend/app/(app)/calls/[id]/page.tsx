"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { fmtDate, fmtDur } from "@/lib/utils";
import { Transcript } from "@/components/transcript";
import { Chip, ErrorState, PageHeader, Panel, Spinner } from "@/components/ui/bits";

export default function CallDetail() {
  const { id } = useParams<{ id: string }>();
  const q = useQuery({ queryKey: ["call", id], queryFn: () => api<any>(`/calls/${id}`) });
  if (q.isLoading) return <div className="grid h-60 place-items-center"><Spinner className="h-6 w-6" /></div>;
  if (q.isError) return <ErrorState message={(q.error as Error).message} retry={() => q.refetch()} />;
  const c = q.data;
  return (
    <>
      <PageHeader title={c.party_name} description={`${c.direction === "inbound" ? "Incoming" : "Outgoing"} call, ${fmtDate(c.started_at)}, ${fmtDur(c.duration_seconds)}`}
        actions={<><Chip value={c.direction} />{c.is_simulation && <Chip value="simulation" label="Simulated call" />}<Chip value={c.status} />{c.lead_class && <Chip value={c.lead_class} />}</>} />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Panel><h2 className="border-b border-line px-4 py-2.5 text-sm font-semibold">Transcript</h2><Transcript messages={c.messages} /></Panel>
        <div className="space-y-6">
          <Panel className="p-4"><h2 className="text-sm font-semibold">Summary</h2><p className="mt-2 text-sm leading-relaxed text-muted">{c.summary || "The call is still in progress."}</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Outcome</dt><dd className="capitalize">{(c.outcome || "Pending").replace(/_/g, " ")}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Language</dt><dd>{c.language === "ur" ? "Urdu" : "English"}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Provider</dt><dd className="capitalize">{c.provider}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Lead score</dt><dd className="tabular-nums">{c.signals?.score ?? 0}</dd></div>
              {c.handoff_rep && <div className="flex justify-between"><dt className="text-muted">Transferred to</dt><dd>{c.handoff_rep}</dd></div>}
            </dl>
            <div className="mt-4 flex flex-wrap gap-3 text-sm">{c.customer_id && <Link className="text-brand hover:underline" href="/customers">Customer record</Link>}{c.lead_id && <Link className="text-brand hover:underline" href="/leads">Lead record</Link>}{c.campaign_id && <Link className="text-brand hover:underline" href={`/campaigns/${c.campaign_id}`}>Campaign</Link>}</div>
          </Panel>
          {!!c.signals?.events?.length && <Panel className="p-4"><h2 className="text-sm font-semibold">Why this lead class</h2><ul className="mt-2 flex flex-wrap gap-1.5">{c.signals.events.map((e: string) => <li key={e} className="rounded bg-sunk px-2 py-1 text-xs">{e.replace(/_/g, " ")}</li>)}</ul></Panel>}
          <Panel><div className="border-b border-line px-4 py-2.5 text-sm font-semibold">Call events</div>
            <ol className="max-h-72 overflow-y-auto p-4 text-sm scroll-thin">{c.events.map((e: any) => <li key={e.id} className="flex justify-between gap-3 py-1"><span>{e.type.replace(/\./g, " ")}</span><span className="text-xs text-muted tabular-nums">{fmtDate(e.created_at)}</span></li>)}</ol></Panel>
        </div>
      </div>
    </>
  );
}
