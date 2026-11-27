"use client";
import { ResourcePage } from "@/components/resource-page";
import { fmtDate } from "@/lib/utils";
export default function Page() {
  return <ResourcePage title="Opt-out list" description="Numbers that must never be called. Campaigns check this list before every call, and callers who say stop are added automatically." path="suppression" noun="Number" writeRole="manager" searchPlaceholder="Search numbers"
    fields={[{ name: "phone", label: "Phone number", required: true, half: true }, { name: "reason", label: "Reason", half: true, placeholder: "opt_out" }]}
    columns={[{ key: "phone", label: "Number", render: (r) => <span className="font-medium tabular-nums">{r.phone}</span> }, { key: "reason", label: "Reason" }, { key: "source", label: "Added by", render: (r) => (r.source === "ai_call" ? "AI agent on a call" : r.source === "manual" ? "Your team" : r.source) }, { key: "created_at", label: "Added", render: (r) => fmtDate(r.created_at) }]} />;
}
