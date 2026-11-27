"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError, type Role } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmtDay } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/form";
import { Chip, ErrorState, PageHeader, Panel, Skeleton } from "@/components/ui/bits";

const ROLES: Role[] = ["viewer", "agent", "manager", "admin", "owner"];
const BLURB: Record<string, string> = { viewer: "Can read everything, change nothing.", agent: "Takes test calls and edits CRM records.", manager: "Runs campaigns, products, agents and the knowledge base.", admin: "Manages users, numbers, providers and audit logs.", owner: "Full control of the organization." };
export default function Users() {
  const { user: me } = useAuth(); const qc = useQueryClient(); const [open, setOpen] = useState(false); const [f, setF] = useState({ full_name: "", email: "", password: "", role: "agent" }); const [err, setErr] = useState("");
  const q = useQuery({ queryKey: ["users"], queryFn: () => api<{ items: any[] }>("/users") });
  const create = useMutation({ mutationFn: () => api("/users", { body: f }), onSuccess: () => { toast.success("User added"); setOpen(false); setF({ full_name: "", email: "", password: "", role: "agent" }); qc.invalidateQueries({ queryKey: ["users"] }); }, onError: (e: ApiError) => setErr(e.message) });
  const patch = useMutation({ mutationFn: ({ id, body }: any) => api(`/users/${id}`, { method: "PATCH", body }), onSuccess: () => { toast.success("User updated"); qc.invalidateQueries({ queryKey: ["users"] }); }, onError: (e: ApiError) => toast.error(e.message) });
  const allowed = ROLES.filter((r) => me && ROLES.indexOf(r) <= ROLES.indexOf(me.role));
  return (
    <>
      <PageHeader title="Users and roles" description="Who can sign in, and what each role may change." actions={<Button onClick={() => { setErr(""); setOpen(true); }}><Plus className="h-4 w-4" />Add user</Button>} />
      <Panel>{q.isError ? <ErrorState message={(q.error as Error).message} retry={() => q.refetch()} /> : !q.data ? <Skeleton className="m-4 h-40" /> : (
        <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead><tr className="border-b border-line text-[13px] text-muted">{["User", "Role", "Status", "Added", ""].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr></thead>
          <tbody>{q.data.items.map((u) => (
            <tr key={u.id} className="border-b border-line/70 last:border-0"><td className="px-4 py-2.5"><p className="font-medium">{u.full_name}</p><p className="text-xs text-muted">{u.email}</p></td>
              <td className="px-4 py-2.5"><Select className="h-8 w-auto py-0 text-xs" aria-label={`Role for ${u.full_name}`} value={u.role} disabled={u.id === me?.id} onChange={(e) => patch.mutate({ id: u.id, body: { role: e.target.value } })}>{allowed.map((r) => <option key={r} value={r}>{r}</option>)}{!allowed.includes(u.role) && <option value={u.role}>{u.role}</option>}</Select></td>
              <td className="px-4 py-2.5"><Chip value={u.is_active ? "running" : "paused"} label={u.is_active ? "Active" : "Deactivated"} /></td><td className="px-4 py-2.5 text-muted">{fmtDay(u.created_at)}</td>
              <td className="px-4 py-2.5 text-right">{u.id !== me?.id && <Button size="sm" variant="outline" onClick={() => patch.mutate({ id: u.id, body: { is_active: !u.is_active } })}>{u.is_active ? "Deactivate" : "Reactivate"}</Button>}</td></tr>))}</tbody></table></div>)}</Panel>
      <ul className="mt-6 grid gap-2 text-sm text-muted sm:grid-cols-2">{ROLES.map((r) => <li key={r}><span className="font-medium capitalize text-ink">{r}</span>: {BLURB[r]}</li>)}</ul>
      <Modal open={open} onOpenChange={setOpen} title="Add a user" description="They can sign in right away with this password. Ask them to change it.">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
          <Field label="Full name"><Input required value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></Field><Field label="Email"><Input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="Temporary password" help="At least 8 characters."><Input type="password" required minLength={8} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
          <Field label="Role" help={BLURB[f.role]}><Select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{allowed.map((r) => <option key={r} value={r}>{r}</option>)}</Select></Field>
          {err && <p className="rounded-ctl bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">{err}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" loading={create.isPending}>Add user</Button></div>
        </form>
      </Modal>
    </>
  );
}
