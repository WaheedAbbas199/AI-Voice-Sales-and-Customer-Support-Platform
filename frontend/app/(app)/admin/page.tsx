"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api, API_URL } from "@/lib/api";
import { Chip, PageHeader, Panel, Skeleton } from "@/components/ui/bits";

export default function Admin() {
  const s = useQuery({ queryKey: ["voice-status"], queryFn: () => api<any>("/voice/status") });
  const ready = useQuery({ queryKey: ["ready"], queryFn: async () => (await fetch(`${API_URL}/ready`)).json(), refetchInterval: 30000 });
  const a = useQuery({ queryKey: ["analytics", "admin"], queryFn: () => api<any>("/analytics/overview", { query: { days: 30 } }) });
  const rows = s.data ? [["Database", ready.data?.status === "ready", ready.data?.status ?? "checking"], ["Language model", s.data.llm.healthy, s.data.llm.provider], ["Speech to text", s.data.stt.available, s.data.stt.provider], ["Text to speech", s.data.tts.available, s.data.tts.provider], ["Telephony", !s.data.telephony.simulation, s.data.telephony.provider]] : [];
  return (
    <>
      <PageHeader title="System status" description="Health of the services behind the console, and where your team can manage access." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>{!s.data ? <Skeleton className="m-4 h-48" /> : <ul>{rows.map(([n, ok, p]: any) => <li key={n} className="flex items-center justify-between border-b border-line/70 px-4 py-3 last:border-0"><span className="text-sm font-medium">{n}</span><span className="flex items-center gap-2 text-sm text-muted capitalize">{String(p).replace(/_/g, " ")}<Chip value={ok ? "done" : "low"} label={ok ? "Ready" : n === "Telephony" ? "Simulation" : "Not active"} /></span></li>)}</ul>}</Panel>
        <Panel className="p-5"><h2 className="font-semibold">Last 30 days</h2>{a.data && <dl className="mt-3 grid grid-cols-2 gap-4 text-sm"><div><dt className="text-muted">Calls</dt><dd className="text-2xl font-semibold tabular-nums">{a.data.totals.calls}</dd></div><div><dt className="text-muted">Customers</dt><dd className="text-2xl font-semibold tabular-nums">{a.data.crm.customers}</dd></div><div><dt className="text-muted">Leads</dt><dd className="text-2xl font-semibold tabular-nums">{a.data.crm.leads}</dd></div><div><dt className="text-muted">Products</dt><dd className="text-2xl font-semibold tabular-nums">{a.data.crm.products}</dd></div></dl>}
          <div className="mt-6 flex flex-wrap gap-4 text-sm"><Link className="text-brand hover:underline" href="/admin/users">Users and roles</Link><Link className="text-brand hover:underline" href="/admin/audit">Audit logs</Link><Link className="text-brand hover:underline" href="/suppression">Opt-out list</Link><Link className="text-brand hover:underline" href="/settings/providers">Providers</Link></div></Panel>
      </div>
    </>
  );
}
