"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Pause, Play, PlayCircle, Square, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError, type Page } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLiveEvents } from "@/lib/live";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { Bars, classTone } from "@/components/charts";
import { Chip, ErrorState, PageHeader, Panel, Spinner } from "@/components/ui/bits";
import { Select, Switch } from "@/components/ui/form";
import { titleCase } from "@/lib/utils";

export default function CampaignDetail() {
  const { id } = useParams<{ id: string }>(); const { can } = useAuth(); const qc = useQueryClient();
  const prog = useQuery({ queryKey: ["campaign", id, "progress"], queryFn: () => api<any>(`/campaigns/${id}/progress`), refetchInterval: 6000 });
  const leads = useQuery({ queryKey: ["campaign", id, "leads"], queryFn: () => api<{ items: any[] }>(`/campaigns/${id}/leads`) });
  const [pick, setPick] = useState(false); const [persona, setPersona] = useState(""); const [ignoreHours, setIgnoreHours] = useState(true); const [chosen, setChosen] = useState<number[]>([]);
  const all = useQuery({ queryKey: ["leads", "all"], queryFn: () => api<Page<any>>("/leads", { query: { page_size: 200 } }), enabled: pick });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["campaign", id] }); qc.invalidateQueries({ queryKey: ["campaigns"] }); qc.invalidateQueries({ queryKey: ["calls"] }); };
  useLiveEvents(() => refresh());
  const act = useMutation({ mutationFn: (a: string) => api(`/campaigns/${id}/${a}`, { method: "POST" }), onSuccess: (_, a) => { toast.success(`Campaign ${a === "start" ? "started" : a + (a.endsWith("e") ? "d" : "ed")}`); refresh(); }, onError: (e: ApiError) => toast.error(e.message) });
  const dispatch = useMutation({
    mutationFn: () => api<any>(`/campaigns/${id}/dispatch`, { body: { limit: 5, persona: persona || undefined, ignore_calling_hours_in_simulation: ignoreHours } }),
    onSuccess: (r) => { const done = r.results.filter((x: any) => x.status === "completed" || x.status === "no_answer").length; const skipped = r.results.filter((x: any) => x.status === "skipped"); const deferred = r.results.filter((x: any) => x.status === "deferred");
      toast.success(`${done} simulated call${done === 1 ? "" : "s"} placed${skipped.length ? `, ${skipped.length} skipped (${[...new Set(skipped.map((s: any) => titleCase(s.reason)))].join(", ")})` : ""}${deferred.length ? `, ${deferred.length} waiting` : ""}`); refresh(); },
    onError: (e: ApiError) => toast.error(e.message) });
  const add = useMutation({ mutationFn: () => api<any>(`/campaigns/${id}/leads`, { body: { lead_ids: chosen } }), onSuccess: (r) => { toast.success(`${r.added} lead${r.added === 1 ? "" : "s"} added`); setPick(false); setChosen([]); refresh(); }, onError: (e: ApiError) => toast.error(e.message) });
  const dup = useMutation({ mutationFn: () => api<any>(`/campaigns/${id}/duplicate`, { method: "POST" }), onSuccess: (c) => { toast.success("Duplicated as a draft"); window.location.href = `/campaigns/${c.id}`; } });
  if (prog.isLoading) return <div className="grid h-60 place-items-center"><Spinner className="h-6 w-6" /></div>;
  if (prog.isError) return <ErrorState message={(prog.error as Error).message} retry={() => prog.refetch()} />;
  const p = prog.data; const c = p.campaign; const mgr = can("manager"); const st = c.status;
  const inCampaign = new Set((leads.data?.items ?? []).map((x) => x.lead_id));
  return (
    <>
      <PageHeader title={c.name} description={c.objective || "No objective written yet."} actions={<><Chip value={st} />
        {mgr && (st === "draft" || st === "stopped") && <Button onClick={() => act.mutate("start")} loading={act.isPending}><Play className="h-4 w-4" />Start</Button>}
        {mgr && st === "running" && <Button variant="outline" onClick={() => act.mutate("pause")}><Pause className="h-4 w-4" />Pause</Button>}
        {mgr && st === "paused" && <Button onClick={() => act.mutate("resume")}><Play className="h-4 w-4" />Resume</Button>}
        {mgr && ["running", "paused"].includes(st) && <Button variant="danger" onClick={() => act.mutate("stop")}><Square className="h-4 w-4" />Stop</Button>}
        {mgr && <Button variant="outline" onClick={() => dup.mutate()}><Copy className="h-4 w-4" />Duplicate</Button>}</>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel className="p-5 lg:col-span-2">
          <div className="flex items-end justify-between"><div><p className="text-sm text-muted">Progress</p><p className="text-4xl font-semibold tabular-nums">{p.percent_complete}%</p></div><p className="text-sm text-muted tabular-nums">{p.total} leads in this campaign</p></div>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-sunk"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${p.percent_complete}%` }} /></div>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <div><h2 className="mb-3 text-sm font-semibold">Lead status</h2><Bars color="bg-inbound" rows={Object.entries(p.by_status).map(([k, v]: any) => ({ label: k, value: v }))} /></div>
            <div><h2 className="mb-3 text-sm font-semibold">Lead quality from calls</h2><Bars rows={["hot", "warm", "cold", "not_interested"].filter((k) => p.lead_classes[k]).map((k) => ({ label: k, value: p.lead_classes[k], tone: classTone[k] }))} /></div>
          </div>
          {!!Object.keys(p.skipped_reasons).length && <p className="mt-5 rounded-ctl bg-sunk px-3 py-2 text-sm text-muted">Skipped for compliance: {Object.entries(p.skipped_reasons).map(([k, v]) => `${v} ${titleCase(k).toLowerCase()}`).join(", ")}.</p>}
        </Panel>
        <Panel className="p-5">
          <h2 className="text-sm font-semibold">Place calls</h2>
          <p className="mt-1 text-sm text-muted">This runs simulated calls through the same engine real calls will use. Each call places up to five leads.</p>
          <div className="mt-4 space-y-3">
            <Select aria-label="Customer behaviour" value={persona} onChange={(e) => setPersona(e.target.value)}><option value="">Vary the customer behaviour</option>{[["interested", "Interested buyer"], ["price_objection", "Price objection"], ["not_interested", "Not interested"], ["callback", "Asks for a callback"], ["urdu_curious", "Urdu speaker"], ["no_answer", "Does not answer"], ["opt_out", "Asks to stop calls"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
            <label className="flex items-start gap-3 text-sm"><Switch checked={ignoreHours} onCheckedChange={setIgnoreHours} label="Ignore calling hours" /><span>Ignore calling hours in this simulation</span></label>
            <Button className="w-full" onClick={() => dispatch.mutate()} loading={dispatch.isPending} disabled={!mgr || st !== "running"}><PlayCircle className="h-4 w-4" />Run next calls</Button>
            {st !== "running" && <p className="text-xs text-muted">Start the campaign to place calls.</p>}
          </div>
        </Panel>
      </div>
      <Panel className="mt-6">
        <div className="flex items-center justify-between border-b border-line px-4 py-2.5"><h2 className="text-sm font-semibold">Leads in this campaign</h2>{mgr && <Button size="sm" variant="outline" onClick={() => setPick(true)}><UserPlus className="h-4 w-4" />Add leads</Button>}</div>
        {!leads.data?.items.length ? <p className="p-8 text-center text-sm text-muted">No leads yet. Add leads to begin.</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead><tr className="border-b border-line text-[13px] text-muted">{["Lead", "Phone", "Status", "Attempts", "Last outcome"].map((h) => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}</tr></thead>
            <tbody>{leads.data.items.map((x) => <tr key={x.id} className="border-b border-line/70 last:border-0"><td className="px-4 py-2.5 font-medium">{x.lead.full_name}</td><td className="px-4 py-2.5 tabular-nums">{x.lead.phone}</td>
              <td className="px-4 py-2.5"><Chip value={x.status === "skipped" ? "denied" : x.status === "pending" ? "new" : x.status} label={x.status === "skipped" ? `Skipped: ${titleCase(x.skip_reason)}` : titleCase(x.status)} /></td><td className="px-4 py-2.5 tabular-nums">{x.attempts}</td><td className="px-4 py-2.5 capitalize">{(x.last_outcome || "").replace(/_/g, " ")}</td></tr>)}</tbody></table></div>)}
      </Panel>
      <p className="mt-4 text-sm text-muted"><Link href={`/calls?campaign=${id}`} className="text-brand hover:underline">See this campaign's calls in call history</Link></p>
      <Modal open={pick} onOpenChange={setPick} title="Add leads" description="Leads on the opt-out list or without consent are skipped automatically when calls start.">
        <div className="max-h-72 space-y-1 overflow-y-auto rounded-ctl border border-line p-2 scroll-thin">{all.data?.items.filter((l) => !inCampaign.has(l.id)).map((l) => (
          <label key={l.id} className="flex items-center gap-2.5 rounded px-1.5 py-1.5 text-sm hover:bg-sunk"><input type="checkbox" checked={chosen.includes(l.id)} onChange={(e) => setChosen(e.target.checked ? [...chosen, l.id] : chosen.filter((x) => x !== l.id))} />
            <span className="flex-1">{l.full_name}</span><span className="text-xs text-muted tabular-nums">{l.phone}</span><Chip value={l.status} /></label>))}{all.data && !all.data.items.filter((l) => !inCampaign.has(l.id)).length && <p className="p-4 text-sm text-muted">Every lead is already in this campaign.</p>}</div>
        <div className="mt-4 flex justify-end gap-2"><Button variant="outline" onClick={() => setPick(false)}>Cancel</Button><Button onClick={() => add.mutate()} disabled={!chosen.length} loading={add.isPending}>Add {chosen.length || ""} lead{chosen.length === 1 ? "" : "s"}</Button></div>
      </Modal>
    </>
  );
}
