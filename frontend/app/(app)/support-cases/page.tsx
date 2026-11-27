"use client";
import Link from "next/link";
import { ResourcePage, RefLabel } from "@/components/resource-page";
import { Chip } from "@/components/ui/bits";
import { fmtDate } from "@/lib/utils";
const st = [{ value: "open", label: "Open" }, { value: "in_progress", label: "In progress" }, { value: "resolved", label: "Resolved" }, { value: "closed", label: "Closed" }];
const pr = [{ value: "low", label: "Low" }, { value: "normal", label: "Normal" }, { value: "high", label: "High" }, { value: "urgent", label: "Urgent" }];
export default function Page() {
  return <ResourcePage title="Support cases" description="Complaints raised on calls. The agent opens the case and keeps adding detail while the caller talks." path="support-cases" noun="Case" searchPlaceholder="Search cases"
    filters={[{ key: "status", label: "Status", options: st }, { key: "priority", label: "Priority", options: pr }]}
    fields={[{ name: "subject", label: "Subject", required: true }, { name: "customer_id", label: "Customer", ref: { path: "customers", label: "full_name" }, half: true }, { name: "assigned_rep_id", label: "Assigned to", ref: { path: "sales-reps", label: "full_name" }, half: true },
      { name: "priority", label: "Priority", type: "select", options: pr, half: true }, { name: "status", label: "Status", type: "select", options: st, half: true }, { name: "details", label: "Details", type: "textarea" }]}
    columns={[{ key: "subject", label: "Case", render: (r) => <span className="font-medium">{r.subject}</span> }, { key: "customer_id", label: "Customer", render: (r) => <RefLabel path="customers" id={r.customer_id} label="full_name" /> },
      { key: "priority", label: "Priority", render: (r) => <Chip value={r.priority} /> }, { key: "status", label: "Status", render: (r) => <Chip value={r.status} /> },
      { key: "assigned_rep_id", label: "Assigned to", render: (r) => <RefLabel path="sales-reps" id={r.assigned_rep_id} label="full_name" /> },
      { key: "call_id", label: "Call", render: (r) => r.call_id ? <Link className="text-brand hover:underline" href={`/calls/${r.call_id}`}>Call {r.call_id}</Link> : "" }, { key: "created_at", label: "Opened", render: (r) => fmtDate(r.created_at) }]} />;
}
