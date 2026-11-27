"use client";
import { ResourcePage, RefLabel } from "@/components/resource-page";
import { Chip } from "@/components/ui/bits";
import { fmtDate } from "@/lib/utils";
export default function Page() {
  return <ResourcePage title="Follow-ups" description="Callbacks and tasks created by agents or by your team, soonest first." path="followups" noun="Follow-up" searchPlaceholder="Search follow-ups"
    filters={[{ key: "status", label: "Status", options: [{ value: "open", label: "Open" }, { value: "done", label: "Done" }, { value: "cancelled", label: "Cancelled" }] }]}
    fields={[{ name: "title", label: "Title", required: true }, { name: "lead_id", label: "Lead", ref: { path: "leads", label: "full_name" }, half: true }, { name: "customer_id", label: "Customer", ref: { path: "customers", label: "full_name" }, half: true },
      { name: "assigned_rep_id", label: "Assigned to", ref: { path: "sales-reps", label: "full_name" }, half: true }, { name: "due_at", label: "Due", type: "datetime", half: true },
      { name: "channel", label: "Channel", type: "select", half: true, options: [{ value: "call", label: "Call" }, { value: "email", label: "Email" }, { value: "whatsapp", label: "WhatsApp" }] },
      { name: "status", label: "Status", type: "select", half: true, options: [{ value: "open", label: "Open" }, { value: "done", label: "Done" }, { value: "cancelled", label: "Cancelled" }] }, { name: "notes", label: "Notes", type: "textarea" }]}
    columns={[{ key: "title", label: "Follow-up", render: (r) => <span className="font-medium">{r.title}</span> }, { key: "lead_id", label: "Lead", render: (r) => <RefLabel path="leads" id={r.lead_id} label="full_name" /> },
      { key: "due_at", label: "Due", render: (r) => fmtDate(r.due_at) || <span className="text-muted">No date</span> }, { key: "assigned_rep_id", label: "Assigned to", render: (r) => <RefLabel path="sales-reps" id={r.assigned_rep_id} label="full_name" /> },
      { key: "status", label: "Status", render: (r) => <Chip value={r.status} /> }]} />;
}
