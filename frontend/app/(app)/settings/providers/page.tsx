"use client";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch } from "@/components/ui/form";
import { Chip, PageHeader, Panel, Skeleton } from "@/components/ui/bits";

const META: Record<string, { title: string; note: string }> = {
  llm: { title: "Language model", note: "Ollama runs locally. Cloud options are ready for adapters and need a key." },
  stt: { title: "Speech to text", note: "Faster-Whisper runs locally on CPU." },
  tts: { title: "Text to speech", note: "Piper runs locally. Check any voice's licence before commercial use." },
  telephony: { title: "Telephony", note: "Simulation is the default. Twilio and SIP need credentials and authorized numbers." },
};
function Card({ kind, options, saved }: { kind: string; options: string[]; saved?: any }) {
  const qc = useQueryClient(); const [provider, setProvider] = useState(saved?.provider ?? options[0]); const [secret, setSecret] = useState(""); const [enabled, setEnabled] = useState(saved?.enabled ?? true); const [model, setModel] = useState(saved?.settings?.model ?? "");
  useEffect(() => { if (saved) { setProvider(saved.provider); setEnabled(saved.enabled); setModel(saved.settings?.model ?? ""); } }, [saved]);
  const save = useMutation({ mutationFn: () => api(`/providers/${kind}`, { method: "PUT", body: { provider, enabled, settings: model ? { model } : {}, secret: secret || undefined } }), onSuccess: () => { toast.success(`${META[kind].title} saved`); setSecret(""); qc.invalidateQueries({ queryKey: ["providers"] }); }, onError: (e: ApiError) => toast.error(e.message) });
  return (
    <Panel className="p-5">
      <div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold">{META[kind].title}</h2><p className="mt-1 text-sm text-muted">{META[kind].note}</p></div>{saved?.has_secret && <Chip value="done" label="Key stored" />}</div>
      <div className="mt-4 space-y-3">
        <Field label="Provider"><Select value={provider} onChange={(e) => setProvider(e.target.value)}>{options.map((o) => <option key={o} value={o}>{o.replace(/_/g, " ")}</option>)}</Select></Field>
        <Field label="Model or voice"><Input value={model} onChange={(e) => setModel(e.target.value)} placeholder="Optional" /></Field>
        <Field label="API key or token" help="Stored encrypted. It is never shown again after saving."><Input type="password" autoComplete="off" value={secret} onChange={(e) => setSecret(e.target.value)} placeholder={saved?.has_secret ? "Leave blank to keep the stored key" : ""} /></Field>
        <label className="flex items-center gap-3 text-sm"><Switch checked={enabled} onCheckedChange={setEnabled} label="Enabled" />Enabled</label>
        <Button onClick={() => save.mutate()} loading={save.isPending}>Save {META[kind].title.toLowerCase()}</Button>
      </div>
    </Panel>
  );
}
export default function Providers() {
  const q = useQuery({ queryKey: ["providers"], queryFn: () => api<any>("/providers") });
  return (
    <>
      <PageHeader title="Provider configuration" description="Choose which services power the agent for your organization. Credentials are encrypted and never sent back to the browser." />
      <p className="mb-6 max-w-3xl rounded-ctl bg-live/15 px-4 py-3 text-sm">Saving here records your choice and credentials per organization. The running server still reads its active providers from its environment settings (LLM_PROVIDER, STT_PROVIDER, TTS_PROVIDER, TELEPHONY_PROVIDER), so a change here takes effect after the matching adapter is enabled on the server.</p>
      {!q.data ? <Skeleton className="h-96" /> : <div className="grid gap-6 md:grid-cols-2">{Object.entries(q.data.kinds as Record<string, string[]>).map(([k, opts]) => <Card key={k} kind={k} options={opts} saved={q.data.items.find((i: any) => i.kind === k)} />)}</div>}
    </>
  );
}
