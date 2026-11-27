"use client";
import { ResourcePage, RefLabel } from "@/components/resource-page";
import { Chip } from "@/components/ui/bits";
export default function Page() {
  return <ResourcePage title="Inbound numbers" description="Each number belongs to one organization, one agent and one set of business hours. After hours the agent says so and still answers product questions." path="inbound-numbers" noun="Number" writeRole="admin" deleteRole="admin" wide searchPlaceholder="Search numbers"
    fields={[{ name: "phone_number", label: "Phone number", required: true, half: true, placeholder: "+922135000100" }, { name: "label", label: "Label", half: true }, { name: "agent_id", label: "Agent", ref: { path: "agents", label: "name" }, half: true }, { name: "enabled", label: "Answer incoming calls", type: "switch", half: true },
      { name: "business_hours_start", label: "Opens (hour, 0 to 23)", type: "number", half: true }, { name: "business_hours_end", label: "Closes (hour, 1 to 24)", type: "number", half: true },
      { name: "greeting", label: "Greeting override", type: "textarea", help: "Optional. Use {biz} and {agent}." }, { name: "after_hours_message", label: "After-hours message", type: "textarea" },
      { name: "handoff_enabled", label: "Allow human handoff", type: "switch", half: true }, { name: "handoff_number", label: "Handoff number", half: true }, { name: "max_duration_seconds", label: "Longest call (seconds)", type: "number", half: true }]}
    columns={[{ key: "phone_number", label: "Number", render: (r) => <div><p className="font-medium tabular-nums">{r.phone_number}</p><p className="text-xs text-muted">{r.label}</p></div> }, { key: "agent_id", label: "Agent", render: (r) => <RefLabel path="agents" id={r.agent_id} label="name" /> },
      { key: "hours", label: "Hours", render: (r) => `${String(r.business_hours_start).padStart(2, "0")}:00 to ${String(r.business_hours_end).padStart(2, "0")}:00` }, { key: "handoff", label: "Handoff", render: (r) => r.handoff_enabled ? r.handoff_number || "Enabled" : "Off" },
      { key: "enabled", label: "Status", render: (r) => <Chip value={r.enabled ? "running" : "paused"} label={r.enabled ? "Answering" : "Disabled"} /> }]} />;
}
