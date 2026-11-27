"use client";
import { ResourcePage } from "@/components/resource-page";
import { Chip } from "@/components/ui/bits";
export default function Page() {
  return <ResourcePage title="AI agents" description="One agent definition serves both inbound and outbound calls. The conversation engine is shared; only the instructions differ." path="agents" noun="Agent" writeRole="manager" wide searchPlaceholder="Search agents"
    fields={[{ name: "name", label: "Agent name", required: true, half: true }, { name: "role", label: "Role", type: "select", half: true, options: [{ value: "sales", label: "Sales" }, { value: "support", label: "Support" }, { value: "hybrid", label: "Sales and support" }] },
      { name: "business_name", label: "Business name spoken on calls", half: true }, { name: "tone", label: "Tone", half: true }, { name: "language", label: "Language", type: "select", half: true, options: [{ value: "auto", label: "Match the caller" }, { value: "en", label: "English" }, { value: "ur", label: "Urdu" }] },
      { name: "max_duration_seconds", label: "Longest call (seconds)", type: "number", half: true }, { name: "greeting", label: "Greeting", type: "textarea", help: "Leave blank for the default. It always discloses that the caller is an AI assistant. Use {biz}, {agent} and {name}." },
      { name: "objectives", label: "Objectives", type: "textarea" }, { name: "qualification_questions", label: "Qualification questions", type: "tags", help: "Asked when a caller shows interest." }, { name: "objection_handling", label: "Objection handling", type: "textarea" },
      { name: "escalation_rules", label: "When to hand off to a human", type: "textarea" }, { name: "allowed_tools", label: "Allowed tools", type: "tags", help: "Blank allows all: lookup_product, search_knowledge, create_inquiry, create_followup, record_opt_out." },
      { name: "allow_inbound", label: "Handles incoming calls", type: "switch", half: true }, { name: "allow_outbound", label: "Handles outgoing calls", type: "switch", half: true }, { name: "active", label: "Active", type: "switch", half: true }]}
    columns={[{ key: "name", label: "Agent", render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-muted">{r.business_name}</p></div> }, { key: "role", label: "Role", render: (r) => <span className="capitalize">{r.role}</span> },
      { key: "language", label: "Language", render: (r) => (r.language === "auto" ? "Matches caller" : r.language === "ur" ? "Urdu" : "English") },
      { key: "dir", label: "Calls", render: (r) => <span className="flex gap-1">{r.allow_inbound && <Chip value="inbound" />}{r.allow_outbound && <Chip value="outbound" />}</span> }, { key: "active", label: "Status", render: (r) => <Chip value={r.active ? "running" : "paused"} label={r.active ? "Active" : "Inactive"} /> }]} />;
}
