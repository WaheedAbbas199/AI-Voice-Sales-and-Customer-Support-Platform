"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, type Page } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Empty, ErrorState, PageHeader, Skeleton } from "@/components/ui/bits";

const COLS = [["new", "New"], ["contacted", "Contacted"], ["warm", "Warm"], ["hot", "Hot"], ["qualified", "Qualified"], ["won", "Won"], ["cold", "Cold"], ["not_interested", "Not interested"]] as const;
const dot: Record<string, string> = { hot: "bg-danger", warm: "bg-live", cold: "bg-cold", won: "bg-ok", qualified: "bg-ok", new: "bg-muted", contacted: "bg-inbound", not_interested: "bg-muted" };

export default function Pipeline() {
  const { can } = useAuth(); const qc = useQueryClient(); const [drag, setDrag] = useState<number | null>(null); const [over, setOver] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["leads", "pipeline"], queryFn: () => api<Page<any>>("/leads", { query: { page_size: 200 } }) });
  const move = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => api(`/leads/${id}`, { method: "PATCH", body: { status } }),
    onMutate: async ({ id, status }) => { await qc.cancelQueries({ queryKey: ["leads", "pipeline"] }); const prev = qc.getQueryData<Page<any>>(["leads", "pipeline"]); qc.setQueryData<Page<any>>(["leads", "pipeline"], (d) => d && { ...d, items: d.items.map((l) => (l.id === id ? { ...l, status } : l)) }); return { prev }; },
    onError: (e: Error, _v, ctx) => { qc.setQueryData(["leads", "pipeline"], ctx?.prev); toast.error(e.message); }, onSettled: () => qc.invalidateQueries({ queryKey: ["leads"] }),
  });
  if (q.isError) return <ErrorState message={(q.error as Error).message} retry={() => q.refetch()} />;
  const items = q.data?.items ?? []; const writable = can("agent");
  return (
    <>
      <PageHeader title="Pipeline" description={writable ? "Drag a lead between columns to change its status. Calls move leads automatically." : "Where every lead stands. Calls move leads automatically."} />
      {q.isLoading ? <Skeleton className="h-96" /> : !items.length ? <Empty title="No leads yet" hint="Import leads or take an incoming call to start filling the pipeline." /> : (
        <div className="flex gap-3 overflow-x-auto pb-4 scroll-thin">
          {COLS.map(([key, label]) => {
            const col = items.filter((l) => l.status === key);
            return (
              <section key={key} onDragOver={(e) => { if (drag) { e.preventDefault(); setOver(key); } }} onDragLeave={() => setOver(null)} onDrop={() => { if (drag) move.mutate({ id: drag, status: key }); setDrag(null); setOver(null); }}
                className={cn("flex w-[248px] shrink-0 flex-col rounded-pan border border-line bg-sunk/60", over === key && "border-brand bg-brand/10")} aria-label={`${label}, ${col.length} leads`}>
                <h2 className="flex items-center gap-2 px-3 py-2.5 text-sm font-semibold"><span className={cn("h-2 w-2 rounded-full", dot[key])} />{label}<span className="ml-auto text-xs font-normal text-muted tabular-nums">{col.length}</span></h2>
                <div className="flex-1 space-y-2 p-2 pt-0">
                  {col.map((l) => (
                    <article key={l.id} draggable={writable} onDragStart={() => setDrag(l.id)} onDragEnd={() => setDrag(null)} className={cn("rounded-ctl border border-line bg-panel p-3 text-sm", writable && "cursor-grab active:cursor-grabbing", drag === l.id && "opacity-40")}>
                      <p className="font-medium">{l.full_name}</p><p className="text-xs text-muted tabular-nums">{l.phone}</p>
                      {l.interest && <p className="mt-1.5 text-xs">{l.interest}</p>}
                      <div className="mt-2 flex items-center justify-between text-xs text-muted"><span>Score {l.score}</span>
                        {writable && <label className="sr-only" htmlFor={`m${l.id}`}>Move {l.full_name}</label>}
                        {writable && <select id={`m${l.id}`} className="rounded border border-line bg-panel px-1 py-0.5 text-xs" value={l.status} onChange={(e) => move.mutate({ id: l.id, status: e.target.value })}>{COLS.map(([k, lb]) => <option key={k} value={k}>{lb}</option>)}<option value="invalid">Invalid</option></select>}</div>
                    </article>))}
                  {!col.length && <p className="px-2 py-6 text-center text-xs text-muted">Empty</p>}
                </div>
              </section>);
          })}
        </div>)}
    </>
  );
}
