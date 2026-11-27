"use client";
import { ResourcePage } from "@/components/resource-page";
export default function Page() {
  return <ResourcePage title="Product categories" description="Group products so agents can recommend by need, such as cooling or kitchen." path="product-categories" noun="Category" searchPlaceholder="Search categories"
    fields={[{ name: "name", label: "Name", required: true }, { name: "description", label: "Description", type: "textarea" }]}
    columns={[{ key: "name", label: "Category", render: (r) => <span className="font-medium">{r.name}</span> }, { key: "description", label: "Description" }]} />;
}
