"use client";
import { ResourcePage } from "@/components/resource-page";
import { Chip } from "@/components/ui/bits";
import { fmtDay } from "@/lib/utils";
const consent = [{ value: "granted", label: "Granted" }, { value: "denied", label: "Denied" }, { value: "unknown", label: "Unknown" }];
export default function Page() {
  return <ResourcePage title="Customers" description="People and businesses you talk to. Consent and language preferences travel with every call." path="customers" noun="Customer"
    searchPlaceholder="Search by name, phone, email or company" filters={[{ key: "consent_status", label: "Consent", options: consent }, { key: "language", label: "Language", options: [{ value: "en", label: "English" }, { value: "ur", label: "Urdu" }] }]}
    fields={[{ name: "full_name", label: "Full name", required: true, half: true }, { name: "phone", label: "Phone", half: true, placeholder: "0300 1234567" }, { name: "email", label: "Email", type: "email", half: true },
      { name: "company", label: "Company", half: true }, { name: "city", label: "City", half: true }, { name: "language", label: "Preferred language", type: "select", half: true, options: [{ value: "en", label: "English" }, { value: "ur", label: "Urdu" }, { value: "mixed", label: "Mixed" }] },
      { name: "consent_status", label: "Consent to be called", type: "select", half: true, options: consent }, { name: "do_not_call", label: "Do not call", type: "switch", half: true, help: "Blocks every outgoing campaign call." },
      { name: "notes", label: "Notes", type: "textarea" }]}
    columns={[{ key: "full_name", label: "Customer", render: (r) => <div><p className="font-medium">{r.full_name}</p><p className="text-xs text-muted">{r.company || r.email}</p></div> },
      { key: "phone", label: "Phone", render: (r) => <span className="tabular-nums">{r.phone}</span> }, { key: "city", label: "City" },
      { key: "language", label: "Language", render: (r) => (r.language === "ur" ? "Urdu" : r.language === "mixed" ? "Mixed" : "English") },
      { key: "consent_status", label: "Consent", render: (r) => r.do_not_call ? <Chip value="denied" label="Do not call" /> : <Chip value={r.consent_status} /> }, { key: "created_at", label: "Added", render: (r) => fmtDay(r.created_at) }]} />;
}
