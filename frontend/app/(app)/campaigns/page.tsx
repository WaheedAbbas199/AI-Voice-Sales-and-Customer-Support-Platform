"use client";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResourcePage, RefLabel } from "@/components/resource-page";
import { Chip } from "@/components/ui/bits";
import { fmtDate } from "@/lib/utils";
export default function Page() {
  return <ResourcePage title="Campaigns" description="Outgoing call campaigns. Pick leads, an agent and products, then start. Every call is checked against consent, opt-outs, retries and calling hours first." path="campaigns" noun="Campaign" writeRole="manager" wide searchPlaceholder="Search campaigns"
    filters={[{ key: "status", label: "Status", options: ["draft", "running", "paused", "stopped", "completed"].map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) })) }]}
    fields={[{ name: "name", label: "Campaign name", required: true }, { name: "agent_id", label: "AI agent", ref: { path: "agents", label: "name" }, half: true }, { name: "language", label: "Language", type: "select", half: true, options: [{ value: "auto", label: "Match the customer" }, { value: "en", label: "English" }, { value: "ur", label: "Urdu" }] },
      { name: "product_ids", label: "Products to talk about", type: "multiref", ref: { path: "products", label: "name" } }, { name: "objective", label: "Objective", type: "textarea" }, { name: "script", label: "Opening script and notes", type: "textarea" },
      { name: "max_retries", label: "Retries for unanswered calls", type: "number", half: true }, { name: "retry_interval_minutes", label: "Minutes between retries", type: "number", half: true }, { name: "schedule_start", label: "Scheduled start", type: "datetime", half: true },
      { name: "enforce_calling_hours", label: "Only call within calling hours", type: "switch", half: true, help: "Keep this on for real campaigns." }]}
    columns={[{ key: "name", label: "Campaign", render: (r) => <Link href={`/campaigns/${r.id}`} className="font-medium text-brand hover:underline">{r.name}</Link> }, { key: "status", label: "Status", render: (r) => <Chip value={r.status} /> },
      { key: "agent_id", label: "Agent", render: (r) => <RefLabel path="agents" id={r.agent_id} label="name" /> }, { key: "products", label: "Products", render: (r) => `${(r.product_ids || []).length}` }, { key: "created_at", label: "Created", render: (r) => fmtDate(r.created_at) }]}
    rowActions={(r) => <Link href={`/campaigns/${r.id}`} aria-label="Open campaign"><Button variant="ghost" size="icon"><ArrowUpRight className="h-3.5 w-3.5" /></Button></Link>} />;
}
