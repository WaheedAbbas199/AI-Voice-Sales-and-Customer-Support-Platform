"use client";
import { ResourcePage } from "@/components/resource-page";
import { Chip } from "@/components/ui/bits";
export default function Page() {
  return <ResourcePage title="Sales representatives" description="People who take over when a caller asks for a human. Mark someone unavailable and the agent offers a callback instead." path="sales-reps" noun="Representative" writeRole="manager" searchPlaceholder="Search representatives"
    fields={[{ name: "full_name", label: "Full name", required: true, half: true }, { name: "phone", label: "Phone", half: true }, { name: "email", label: "Email", type: "email", half: true }, { name: "available", label: "Available for handoff", type: "switch", half: true }, { name: "languages", label: "Languages", type: "tags", placeholder: "en, ur" }]}
    columns={[{ key: "full_name", label: "Representative", render: (r) => <span className="font-medium">{r.full_name}</span> }, { key: "phone", label: "Phone" }, { key: "email", label: "Email" },
      { key: "languages", label: "Languages", render: (r) => (r.languages || []).join(", ") }, { key: "available", label: "Handoff", render: (r) => <Chip value={r.available ? "done" : "cancelled"} label={r.available ? "Available" : "Unavailable"} /> }]} />;
}
