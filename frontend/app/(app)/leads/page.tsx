"use client";
import { useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { ResourcePage, RefLabel } from "@/components/resource-page";
import { Chip } from "@/components/ui/bits";
const status = ["new", "contacted", "qualified", "hot", "warm", "cold", "not_interested", "invalid", "won"].map((s) => ({ value: s, label: s.replace("_", " ").replace(/^\w/, (c) => c.toUpperCase()) }));
export default function Page() {
  const qc = useQueryClient(); const file = useRef<HTMLInputElement>(null);
  const upload = async (f: File) => {
    const fd = new FormData(); fd.append("file", f);
    try { const r = await api<any>("/leads/import", { form: fd }); toast.success(`${r.created} imported, ${r.duplicates} duplicates skipped${r.invalid.length ? `, ${r.invalid.length} invalid rows` : ""}${r.suppressed_marked ? `, ${r.suppressed_marked} on opt-out list` : ""}`); qc.invalidateQueries({ queryKey: ["leads"] }); }
    catch (e: any) { toast.error(e.message); }
  };
  return <ResourcePage title="Leads" description="Everyone you might call. Import a CSV or Excel file, or let inbound calls create leads for you." path="leads" noun="Lead" searchPlaceholder="Search by name, phone or interest"
    filters={[{ key: "status", label: "Status", options: status }]}
    extraActions={<><input ref={file} type="file" hidden accept=".csv,.xlsx" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
      <Button variant="outline" onClick={() => file.current?.click()}><Upload className="h-4 w-4" />Import CSV or Excel</Button></>}
    fields={[{ name: "full_name", label: "Full name", required: true, half: true }, { name: "phone", label: "Phone", required: true, half: true }, { name: "email", label: "Email", type: "email", half: true },
      { name: "source", label: "Source", half: true, placeholder: "website, referral, import" }, { name: "status", label: "Status", type: "select", half: true, options: status }, { name: "interest", label: "Interested in", half: true },
      { name: "assigned_rep_id", label: "Assigned rep", ref: { path: "sales-reps", label: "full_name" }, half: true }, { name: "consent_status", label: "Consent", type: "select", half: true, options: [{ value: "granted", label: "Granted" }, { value: "denied", label: "Denied" }, { value: "unknown", label: "Unknown" }] }]}
    columns={[{ key: "full_name", label: "Lead", render: (r) => <div><p className="font-medium">{r.full_name}</p><p className="text-xs text-muted">{r.email}</p></div> }, { key: "phone", label: "Phone", render: (r) => <span className="tabular-nums">{r.phone}</span> },
      { key: "status", label: "Status", render: (r) => <Chip value={r.status} /> }, { key: "score", label: "Score", render: (r) => <span className="tabular-nums">{r.score}</span> }, { key: "interest", label: "Interest" },
      { key: "source", label: "Source" }, { key: "assigned_rep_id", label: "Rep", render: (r) => <RefLabel path="sales-reps" id={r.assigned_rep_id} label="full_name" /> }]} />;
}
