"use client";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError, type Page, type Role } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "./ui/button";
import { Modal } from "./ui/dialog";
import { Field, Input, Select, Switch, Textarea } from "./ui/form";
import { Empty, ErrorState, PageHeader, Pagination, Panel, Skeleton } from "./ui/bits";

export type FieldDef = {
  name: string; label: string; type?: "text" | "email" | "number" | "textarea" | "select" | "switch" | "tags" | "datetime" | "faqs" | "multiref";
  options?: { value: string; label: string }[]; ref?: { path: string; label: string }; required?: boolean; help?: string; half?: boolean; placeholder?: string; step?: string;
};
export type ColumnDef = { key: string; label: string; render?: (row: any) => React.ReactNode; className?: string };
export type FilterDef = { key: string; label: string; options: { value: string; label: string }[] };

function toForm(fields: FieldDef[], row?: any) {
  const v: Record<string, any> = {};
  for (const f of fields) {
    const raw = row?.[f.name];
    if (f.type === "switch") v[f.name] = raw ?? true;
    else if (f.type === "multiref") v[f.name] = Array.isArray(raw) ? raw : [];
    else if (f.type === "tags") v[f.name] = Array.isArray(raw) ? raw.join(", ") : "";
    else if (f.type === "faqs") v[f.name] = Array.isArray(raw) ? raw.map((x: any) => `${x.q} | ${x.a}`).join("\n") : "";
    else if (f.type === "datetime") v[f.name] = raw ? new Date(raw).toISOString().slice(0, 16) : "";
    else v[f.name] = raw ?? "";
  }
  return v;
}
function toPayload(fields: FieldDef[], form: Record<string, any>, editing: boolean) {
  const p: Record<string, any> = {};
  for (const f of fields) {
    const raw = form[f.name];
    let val: any = raw;
    if (f.type === "number" || (f.ref && raw !== "")) val = raw === "" ? null : Number(raw);
    if (f.type === "multiref") val = (raw as number[]) ?? [];
    if (f.type === "tags") val = String(raw).split(",").map((s) => s.trim()).filter(Boolean);
    if (f.type === "faqs") val = String(raw).split("\n").map((l) => l.split("|")).filter((a) => a.length >= 2).map((a) => ({ q: a[0].trim(), a: a.slice(1).join("|").trim() }));
    if (f.type === "datetime") val = raw ? new Date(raw).toISOString() : null;
    if (f.type === "multiref") { p[f.name] = val; continue; }
    if (val === "" || val === undefined) val = editing && f.type !== "number" && !f.ref ? "" : null;
    if (val !== null) p[f.name] = val; else if (editing && (f.ref || f.type === "datetime")) p[f.name] = null;
  }
  return p;
}

function RefOptions({ f }: { f: FieldDef }) {
  const { data } = useQuery({ queryKey: ["ref", f.ref!.path], queryFn: () => api<Page<any>>(`/${f.ref!.path}`, { query: { page_size: 200 } }), staleTime: 60_000 });
  return <>{data?.items.map((o) => <option key={o.id} value={o.id}>{o[f.ref!.label]}</option>)}</>;
}

function MultiRef({ f, value, onChange }: { f: FieldDef; value: number[]; onChange: (v: number[]) => void }) {
  const { data } = useQuery({ queryKey: ["ref", f.ref!.path], queryFn: () => api<Page<any>>(`/${f.ref!.path}`, { query: { page_size: 200 } }), staleTime: 60_000 });
  if (!data?.items.length) return <p className="text-sm text-muted">Nothing to choose from yet.</p>;
  return (
    <div className="max-h-40 space-y-1 overflow-y-auto rounded-ctl border border-line p-2 scroll-thin">
      {data.items.map((o) => (
        <label key={o.id} className="flex items-center gap-2 rounded px-1.5 py-1 text-sm hover:bg-sunk">
          <input type="checkbox" checked={value.includes(o.id)} onChange={(e) => onChange(e.target.checked ? [...value, o.id] : value.filter((x) => x !== o.id))} />{o[f.ref!.label]}
        </label>))}
    </div>
  );
}

export function RefLabel({ path, id, label }: { path: string; id?: number | null; label: string }) {
  const { data } = useQuery({ queryKey: ["ref", path], queryFn: () => api<Page<any>>(`/${path}`, { query: { page_size: 200 } }), staleTime: 60_000 });
  if (!id) return <span className="text-muted">None</span>;
  return <>{data?.items.find((o) => o.id === id)?.[label] ?? `#${id}`}</>;
}

export function ResourcePage(props: {
  title: string; description: string; path: string; noun: string; fields: FieldDef[]; columns: ColumnDef[]; filters?: FilterDef[]; searchPlaceholder?: string;
  writeRole?: Role; deleteRole?: Role; canCreate?: boolean; wide?: boolean; emptyHint?: string; extraActions?: React.ReactNode; rowActions?: (row: any) => React.ReactNode; pageSize?: number;
}) {
  const { path, fields, columns, noun } = props;
  const { can } = useAuth();
  const qc = useQueryClient();
  const [q, setQ] = useState(""); const [dq, setDq] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<any | null>(null); const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Record<string, any>>({}); const [err, setErr] = useState("");
  const [del, setDel] = useState<any | null>(null);
  const size = props.pageSize ?? 20;
  useEffect(() => { const t = setTimeout(() => { setDq(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  const key = useMemo(() => [path, dq, filters, page], [path, dq, filters, page]);
  const list = useQuery({ queryKey: key, queryFn: () => api<Page<any>>(`/${path}`, { query: { q: dq, page, page_size: size, ...filters } }), placeholderData: (p) => p });
  const canWrite = can(props.writeRole ?? "agent"); const canDelete = can(props.deleteRole ?? "manager");

  const save = useMutation({
    mutationFn: () => editing ? api(`/${path}/${editing.id}`, { method: "PATCH", body: toPayload(fields, form, true) }) : api(`/${path}`, { body: toPayload(fields, form, false) }),
    onSuccess: () => { toast.success(editing ? `${noun} saved` : `${noun} added`); setOpen(false); qc.invalidateQueries({ queryKey: [path] }); },
    onError: (e: ApiError) => setErr(e.message),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api(`/${path}/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success(`${noun} deleted`); setDel(null); qc.invalidateQueries({ queryKey: [path] }); },
    onError: (e: ApiError) => { toast.error(e.message); setDel(null); },
  });
  const openForm = (row?: any) => { setEditing(row ?? null); setForm(toForm(fields, row)); setErr(""); setOpen(true); };
  const missing = fields.filter((f) => f.required && (form[f.name] === "" || form[f.name] == null));

  return (
    <>
      <PageHeader title={props.title} description={props.description} actions={<>{props.extraActions}{canWrite && props.canCreate !== false && <Button onClick={() => openForm()}><Plus className="h-4 w-4" />Add {noun.toLowerCase()}</Button>}</>} />
      <Panel>
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted" />
            <Input className="pl-8" placeholder={props.searchPlaceholder ?? "Search"} aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {props.filters?.map((f) => (
            <Select key={f.key} aria-label={f.label} className="w-auto min-w-[140px]" value={filters[f.key] ?? ""} onChange={(e) => { setFilters({ ...filters, [f.key]: e.target.value }); setPage(1); }}>
              <option value="">{f.label}: all</option>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          ))}
        </div>
        {list.isError ? <ErrorState message={(list.error as Error).message} retry={() => list.refetch()} /> : list.isLoading ? (
          <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-9" />)}</div>
        ) : !list.data?.items.length ? (
          <Empty title={dq || Object.values(filters).some(Boolean) ? `No ${noun.toLowerCase()} matches those filters` : `No ${noun.toLowerCase()} yet`} hint={props.emptyHint}
            action={canWrite && props.canCreate !== false && !dq ? <Button size="sm" onClick={() => openForm()}><Plus className="h-4 w-4" />Add {noun.toLowerCase()}</Button> : undefined} />
        ) : (
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead><tr className="border-b border-line text-[13px] text-muted">{columns.map((c) => <th key={c.key} className={`px-4 py-2.5 font-medium ${c.className ?? ""}`}>{c.label}</th>)}<th className="w-24 px-4 py-2.5"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {list.data.items.map((row) => (
                  <tr key={row.id} className="border-b border-line/70 last:border-0 hover:bg-sunk/60">
                    {columns.map((c) => <td key={c.key} className={`px-4 py-2.5 align-middle ${c.className ?? ""}`}>{c.render ? c.render(row) : (row[c.key] ?? "")}</td>)}
                    <td className="px-4 py-2.5"><div className="flex justify-end gap-0.5">
                      {props.rowActions?.(row)}
                      {canWrite && <Button variant="ghost" size="icon" aria-label={`Edit ${noun.toLowerCase()}`} onClick={() => openForm(row)}><Pencil className="h-3.5 w-3.5" /></Button>}
                      {canDelete && <Button variant="ghost" size="icon" aria-label={`Delete ${noun.toLowerCase()}`} onClick={() => setDel(row)}><Trash2 className="h-3.5 w-3.5 text-danger" /></Button>}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {list.data && <Pagination page={page} pageSize={size} total={list.data.total} onPage={setPage} />}
      </Panel>

      <Modal open={open} onOpenChange={setOpen} title={editing ? `Edit ${noun.toLowerCase()}` : `Add ${noun.toLowerCase()}`} wide={props.wide}>
        <form onSubmit={(e) => { e.preventDefault(); if (!missing.length) save.mutate(); }} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((f) => (
              <Field key={f.name} label={f.label + (f.required ? "" : "")} help={f.help} className={f.half ? "" : f.type === "textarea" || f.type === "faqs" || f.type === "tags" || f.type === "multiref" ? "sm:col-span-2" : ""}>
                {f.type === "multiref" ? <MultiRef f={f} value={form[f.name] ?? []} onChange={(v) => setForm({ ...form, [f.name]: v })} /> : f.type === "switch" ? <div className="pt-1"><Switch checked={!!form[f.name]} onCheckedChange={(v) => setForm({ ...form, [f.name]: v })} label={f.label} /></div>
                  : f.type === "textarea" || f.type === "faqs" ? <Textarea placeholder={f.type === "faqs" ? "One per line: question | answer" : f.placeholder} value={form[f.name] ?? ""} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />
                  : f.type === "select" || f.ref ? (
                    <Select value={form[f.name] ?? ""} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}>
                      <option value="">{f.required ? "Choose one" : "None"}</option>{f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}{f.ref && <RefOptions f={f} />}
                    </Select>)
                  : <Input type={f.type === "datetime" ? "datetime-local" : f.type === "tags" ? "text" : f.type ?? "text"} step={f.step} required={f.required} placeholder={f.type === "tags" ? "Separate with commas" : f.placeholder}
                      value={form[f.name] ?? ""} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />}
              </Field>
            ))}
          </div>
          {err && <p className="rounded-ctl bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">{err}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={save.isPending} disabled={!!missing.length}>{editing ? "Save changes" : `Add ${noun.toLowerCase()}`}</Button>
          </div>
        </form>
      </Modal>
      <Modal open={!!del} onOpenChange={(o) => !o && setDel(null)} title={`Delete this ${noun.toLowerCase()}?`} description="This can't be undone. Related records keep their history but lose the link.">
        <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setDel(null)}>Keep it</Button><Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate(del.id)}>Delete {noun.toLowerCase()}</Button></div>
      </Modal>
    </>
  );
}
