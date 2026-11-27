"use client";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { fmtDate, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Empty, ErrorState, PageHeader, Panel, Skeleton } from "@/components/ui/bits";

export default function Notifications() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["notifications"], queryFn: () => api<{ items: any[] }>("/notifications") });
  const done = () => { qc.invalidateQueries({ queryKey: ["notifications"] }); qc.invalidateQueries({ queryKey: ["notif-unread"] }); };
  const readAll = useMutation({ mutationFn: () => api("/notifications/read-all", { method: "POST" }), onSuccess: done });
  const readOne = useMutation({ mutationFn: (id: number) => api(`/notifications/${id}/read`, { method: "POST" }), onSuccess: done });
  return (
    <>
      <PageHeader title="Notifications" description="Hot leads, handoffs and new support cases from your calls." actions={<Button variant="outline" onClick={() => readAll.mutate()} disabled={!q.data?.items.some((n) => !n.read)}>Mark all as read</Button>} />
      <Panel>
        {q.isError ? <ErrorState message={(q.error as Error).message} retry={() => q.refetch()} /> : q.isLoading ? <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div> : !q.data?.items.length ? <Empty title="You're all caught up" hint="Alerts appear here when a call needs your team." /> : (
          <ul>{q.data.items.map((n) => (
            <li key={n.id} className={cn("flex items-start gap-3 border-b border-line/70 px-4 py-3 last:border-0", !n.read && "bg-brand/[0.06]")}>
              <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-line" : "bg-danger")} aria-label={n.read ? "Read" : "Unread"} />
              <div className="min-w-0 flex-1"><p className="text-sm font-medium">{n.link ? <Link href={n.link} className="hover:text-brand hover:underline" onClick={() => !n.read && readOne.mutate(n.id)}>{n.title}</Link> : n.title}</p><p className="text-sm text-muted">{n.body}</p></div>
              <div className="flex shrink-0 flex-col items-end gap-1"><span className="text-xs text-muted">{fmtDate(n.created_at)}</span>{!n.read && <button className="text-xs text-brand hover:underline" onClick={() => readOne.mutate(n.id)}>Mark read</button>}</div></li>))}</ul>)}
      </Panel>
    </>
  );
}
