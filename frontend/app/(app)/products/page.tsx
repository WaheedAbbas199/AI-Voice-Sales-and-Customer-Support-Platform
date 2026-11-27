"use client";
import { ResourcePage, RefLabel } from "@/components/resource-page";
import { Chip } from "@/components/ui/bits";
import { fmtMoney } from "@/lib/utils";
const av = [{ value: "in_stock", label: "In stock" }, { value: "low_stock", label: "Low stock" }, { value: "out_of_stock", label: "Out of stock" }, { value: "preorder", label: "Pre-order" }];
export default function Page() {
  return <ResourcePage title="Products" description="The source of truth for price and stock. Agents read these records live and never guess a number." path="products" noun="Product" wide writeRole="manager" searchPlaceholder="Search by name, SKU or description"
    filters={[{ key: "availability", label: "Availability", options: av }]}
    fields={[{ name: "name", label: "Product name", required: true, half: true }, { name: "sku", label: "SKU", half: true }, { name: "category_id", label: "Category", ref: { path: "product-categories", label: "name" }, half: true },
      { name: "price", label: "Price", type: "number", step: "0.01", half: true }, { name: "currency", label: "Currency", half: true, placeholder: "PKR" }, { name: "stock_quantity", label: "Units in stock", type: "number", half: true },
      { name: "availability", label: "Availability", type: "select", options: av, half: true }, { name: "active", label: "Offered to callers", type: "switch", half: true },
      { name: "description", label: "Description", type: "textarea" }, { name: "features", label: "Key features", type: "tags", help: "Agents quote the first few when a caller asks for details." }, { name: "faqs", label: "FAQs", type: "faqs" }]}
    columns={[{ key: "name", label: "Product", render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-muted">{r.sku}</p></div> },
      { key: "category_id", label: "Category", render: (r) => <RefLabel path="product-categories" id={r.category_id} label="name" /> }, { key: "price", label: "Price", render: (r) => <span className="tabular-nums">{fmtMoney(r.price, r.currency)}</span> },
      { key: "stock_quantity", label: "Stock", render: (r) => <span className="tabular-nums">{r.stock_quantity}</span> }, { key: "availability", label: "Availability", render: (r) => <Chip value={r.availability} /> },
      { key: "active", label: "Offered", render: (r) => (r.active ? "Yes" : "Hidden") }]} />;
}
