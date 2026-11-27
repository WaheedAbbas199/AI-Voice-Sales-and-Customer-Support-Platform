"use client";
import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, RefreshCw, Search, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn, fmtDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { Input } from "@/components/ui/form";
import { Chip, Empty, ErrorState, PageHeader, Panel, Skeleton } from "@/components/ui/bits";

export default function Knowledge() {
  const { can } = useAuth(); const qc = useQueryClient(); const file = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false); const [busy, setBusy] = useState(false); const [view, setView] = useState<any>(null); const [del, setDel] = useState<any>(null);
  const [query, setQuery] = useState(""); const [res, setRes] = useState<any>(null);
  const docs = useQuery({ queryKey: ["kb"], queryFn: () => api<{ items: any[] }>("/kb/documents") });
  const chunks = useQuery({ queryKey: ["kb", "chunks", view?.id], queryFn: () => api<{ items: any[] }>(`/kb/documents/${view.id}/chunks`), enabled: !!view });
  const mgr = can("manager");
  const upload = async (files: FileList | File[]) => {
    setBusy(true);
    for (const f of Array.from(files)) {
      const fd = new FormData(); fd.append("file", f);
      try { const d = await api<any>("/kb/documents", { form: fd }); toast.success(`${f.name} indexed as ${d.chunk_count} passage${d.chunk_count === 1 ? "" : "s"}${d.flagged_injection ? ". Instruction-like text was removed." : ""}`); }
      catch (e: any) { toast.error(`${f.name}: ${e.message}`); }
    }
    setBusy(false); qc.invalidateQueries({ queryKey: ["kb"] });
  };
  const reindex = useMutation({ mutationFn: (id: number) => api<any>(`/kb/documents/${id}/reindex`, { method: "POST" }), onSuccess: (r) => toast.success(`${r.reindexed_chunks} passages re-indexed`) });
  const remove = useMutation({ mutationFn: (id: number) => api(`/kb/documents/${id}`, { method: "DELETE" }), onSuccess: () => { toast.success("Document deleted"); setDel(null); qc.invalidateQueries({ queryKey: ["kb"] }); }, onError: (e: ApiError) => toast.error(e.message) });
  const search = useMutation({ mutationFn: () => api<any>("/kb/search", { body: { query, top_k: 3 } }), onSuccess: setRes, onError: (e: ApiError) => toast.error(e.message) });
  return (
    <>
      <PageHeader title="Knowledge base" description="Policies, manuals and FAQs the agent can quote. Prices and stock never come from here; they come from your product records." />
      {mgr && (
        <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files); }}
          className={cn("mb-6 flex flex-col items-center gap-2 rounded-pan border border-dashed border-line bg-panel px-6 py-10 text-center transition-colors", drag && "border-brand bg-brand/5")}>
          <UploadCloud className="h-7 w-7 text-muted" strokeWidth={1.5} /><p className="font-medium">Drop PDF, DOCX, TXT or CSV files here</p><p className="text-sm text-muted">Up to 10 MB each. Uploading the same filename again creates a new version.</p>
          <input ref={file} type="file" hidden multiple accept=".pdf,.docx,.txt,.csv" onChange={(e) => e.target.files && upload(e.target.files)} />
          <Button variant="outline" onClick={() => file.current?.click()} loading={busy}>Choose files</Button>
        </div>)}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel>
          <div className="border-b border-line px-4 py-2.5 text-sm font-semibold">Documents</div>
          {docs.isError ? <ErrorState message={(docs.error as Error).message} retry={() => docs.refetch()} /> : docs.isLoading ? <div className="space-y-2 p-4"><Skeleton className="h-12" /><Skeleton className="h-12" /></div> : !docs.data?.items.length ? <Empty title="No documents yet" hint="Upload your warranty, delivery and returns policies so callers get accurate answers." /> : (
            <ul>{docs.data.items.map((d) => (
              <li key={d.id} className="flex items-center gap-3 border-b border-line/70 px-4 py-3 last:border-0">
                <FileText className="h-5 w-5 shrink-0 text-muted" strokeWidth={1.5} />
                <button className="min-w-0 flex-1 text-left" onClick={() => setView(d)}><p className="truncate text-sm font-medium hover:text-brand">{d.title}</p><p className="text-xs text-muted">Version {d.version}, {d.chunk_count} passages, {fmtDate(d.created_at)}</p></button>
                {d.flagged_injection && <Chip value="high" label="Instruction-like text removed" />}<Chip value={d.status === "indexed" ? "done" : d.status} label={d.status === "indexed" ? "Indexed" : d.status} />
                {mgr && <><Button variant="ghost" size="icon" aria-label="Re-index" onClick={() => reindex.mutate(d.id)}><RefreshCw className="h-3.5 w-3.5" /></Button><Button variant="ghost" size="icon" aria-label="Delete document" onClick={() => setDel(d)}><Trash2 className="h-3.5 w-3.5 text-danger" /></Button></>}
              </li>))}</ul>)}
        </Panel>
        <Panel className="p-4">
          <h2 className="text-sm font-semibold">Test what the agent can find</h2>
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (query.trim()) search.mutate(); }}><Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ask a customer question" aria-label="Test question" /><Button type="submit" loading={search.isPending}><Search className="h-4 w-4" />Search</Button></form>
          {res && (!res.answerable ? <p className="mt-4 rounded-ctl bg-sunk px-3 py-3 text-sm">No verified answer found. On a call, the agent would say so and log an inquiry instead of guessing.</p> : (
            <ul className="mt-4 space-y-3">{res.items.map((r: any) => <li key={r.chunk_id} className="rounded-ctl border border-line p-3 text-sm"><p className="leading-relaxed">{r.text}</p><p className="mt-2 text-xs text-muted">{r.source}, match {Math.round(r.score * 100)}%</p></li>)}</ul>))}
        </Panel>
      </div>
      <Modal open={!!view} onOpenChange={(o) => !o && setView(null)} title={view?.title ?? ""} description={`Version ${view?.version}. These are the passages the agent searches.`} wide>
        <div className="max-h-[60vh] space-y-3 overflow-y-auto scroll-thin">{chunks.data?.items.map((c) => <div key={c.id} className="rounded-ctl border border-line p-3 text-sm"><p className="mb-1 text-xs text-muted">Passage {c.position + 1}</p><p className="whitespace-pre-wrap leading-relaxed">{c.text}</p></div>)}</div>
      </Modal>
      <Modal open={!!del} onOpenChange={(o) => !o && setDel(null)} title="Delete this document?" description="The agent will stop using it immediately."><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setDel(null)}>Keep it</Button><Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate(del.id)}>Delete document</Button></div></Modal>
    </>
  );
}
