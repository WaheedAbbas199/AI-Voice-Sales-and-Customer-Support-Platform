"use client";
import { ResourcePage, RefLabel } from "@/components/resource-page";
import { Chip } from "@/components/ui/bits";
import { fmtDate } from "@/lib/utils";
import Link from "next/link";
export default function Page() {
  return <ResourcePage title="Customer inquiries" description="Questions and buying interest captured on calls, including questions the agent couldn't answer from verified information." path="inquiries" noun="Inquiry" searchPlaceholder="Search inquiries"
    filters={[{ key: "status", label: "Status", options: [{ value: "open", label: "Open" }, { value: "answered", label: "Answered" }, { value: "closed", label: "Closed" }] }]}
    fields={[{ name: "subject", label: "Subject", required: true }, { name: "customer_id", label: "Customer", ref: { path: "customers", label: "full_name" }, half: true }, { name: "product_id", label: "Product", ref: { path: "products", label: "name" }, half: true },
      { name: "status", label: "Status", type: "select", half: true, options: [{ value: "open", label: "Open" }, { value: "answered", label: "Answered" }, { value: "closed", label: "Closed" }] }, { name: "details", label: "Details", type: "textarea" }]}
    columns={[{ key: "subject", label: "Inquiry", render: (r) => <div><p className="font-medium">{r.subject}</p><p className="line-clamp-1 max-w-md text-xs text-muted">{r.details}</p></div> },
      { key: "customer_id", label: "Customer", render: (r) => <RefLabel path="customers" id={r.customer_id} label="full_name" /> }, { key: "product_id", label: "Product", render: (r) => <RefLabel path="products" id={r.product_id} label="name" /> },
      { key: "status", label: "Status", render: (r) => <Chip value={r.status} /> }, { key: "call_id", label: "Call", render: (r) => r.call_id ? <Link className="text-brand underline-offset-2 hover:underline" href={`/calls/${r.call_id}`}>Call {r.call_id}</Link> : "" }, { key: "created_at", label: "Created", render: (r) => fmtDate(r.created_at) }]} />;
}
