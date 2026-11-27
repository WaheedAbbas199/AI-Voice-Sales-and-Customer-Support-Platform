"use client";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { PageHeader, Panel, Skeleton } from "@/components/ui/bits";

export default function Org() {
  const qc = useQueryClient(); const q = useQuery({ queryKey: ["organization"], queryFn: () => api<any>("/organization") });
  const [f, setF] = useState<any>(null); useEffect(() => { if (q.data) setF(q.data); }, [q.data]);
  const save = useMutation({ mutationFn: () => api("/organization", { method: "PATCH", body: { name: f.name, timezone: f.timezone, calling_start: Number(f.calling_start), calling_end: Number(f.calling_end), business_description: f.business_description } }), onSuccess: () => { toast.success("Organization saved"); qc.invalidateQueries(); }, onError: (e: ApiError) => toast.error(e.message) });
  return (
    <>
      <PageHeader title="Organization" description="Your business details and the hours outgoing campaigns may call." />
      <Panel className="max-w-2xl p-6">{!f ? <Skeleton className="h-64" /> : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          <Field label="Business name"><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Timezone" help="Calling hours are measured in this timezone, for example Asia/Karachi."><Input value={f.timezone} onChange={(e) => setF({ ...f, timezone: e.target.value })} /></Field>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Calling starts (hour)"><Input type="number" min={0} max={23} value={f.calling_start} onChange={(e) => setF({ ...f, calling_start: e.target.value })} /></Field><Field label="Calling ends (hour)"><Input type="number" min={1} max={24} value={f.calling_end} onChange={(e) => setF({ ...f, calling_end: e.target.value })} /></Field></div>
          <Field label="About the business"><Textarea value={f.business_description} onChange={(e) => setF({ ...f, business_description: e.target.value })} /></Field>
          <Button type="submit" loading={save.isPending}>Save changes</Button>
        </form>)}</Panel>
    </>
  );
}
