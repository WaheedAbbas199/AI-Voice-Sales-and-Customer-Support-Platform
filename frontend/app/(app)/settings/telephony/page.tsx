"use client";
import { useQuery } from "@tanstack/react-query";
import { Check, Circle } from "lucide-react";
import { api, API_URL } from "@/lib/api";
import { PageHeader, Panel, Skeleton } from "@/components/ui/bits";

export default function Telephony() {
  const s = useQuery({ queryKey: ["voice-status"], queryFn: () => api<any>("/voice/status") });
  const numbers = useQuery({ queryKey: ["inbound-numbers", "count"], queryFn: () => api<any>("/inbound-numbers") });
  const sim = s.data?.telephony.simulation !== false;
  const steps = [
    ["Simulation works end to end", true, "Incoming and outgoing test calls run through the shared engine."],
    ["Telephony provider configured on the server", !sim, "Set TELEPHONY_PROVIDER=twilio with TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN."],
    ["Inbound number saved", !!numbers.data?.total, "Add the number you bought on the Inbound numbers page, in international format."],
    ["Webhooks pointed at this server", false, "Set your provider's voice webhook to the URL below. The server must be reachable over HTTPS."],
    ["Webhook signatures verified", false, "The server rejects any request whose signature does not match, so test with the provider's console."],
    ["Calling permissions confirmed", false, "You have consent, an authorized caller ID, AI disclosure and opt-out handling as required where you call."],
  ] as const;
  return (
    <>
      <PageHeader title="Telephony" description="How calls reach the agent. Until a provider is connected, every call is a labelled simulation." />
      {!s.data ? <Skeleton className="h-60" /> : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel className="p-5"><h2 className="font-semibold">Current mode</h2><p className="mt-2 text-3xl font-semibold capitalize">{s.data.telephony.provider}</p>
            <p className="mt-2 text-sm text-muted">{sim ? "No call can reach a phone network. Anything you place or receive on this console is a test." : "A real provider is active. Outgoing campaigns will dial real numbers."}</p>
            <h3 className="mt-6 text-sm font-semibold">Webhook URLs for Twilio</h3>
            <dl className="mt-2 space-y-2 text-sm">{[["Voice (incoming call)", "voice"], ["Speech result", "gather"], ["Call status", "status"]].map(([l, p]) => <div key={p}><dt className="text-muted">{l}</dt><dd className="break-all rounded bg-sunk px-2 py-1 tabular-nums">{API_URL}/api/v1/telephony/twilio/{p}</dd></div>)}</dl>
            <p className="mt-3 text-xs text-muted">The Twilio adapter is written and unit-tested for signature checks and call flow with a mocked provider. It has not been run against live Twilio in this build.</p></Panel>
          <Panel className="p-5"><h2 className="font-semibold">Go-live checklist</h2>
            <ol className="mt-3 space-y-3">{steps.map(([t, done, d]) => <li key={t} className="flex gap-3"><span className={done ? "mt-0.5 text-ok" : "mt-0.5 text-muted"}>{done ? <Check className="h-4 w-4" /> : <Circle className="h-4 w-4" />}</span><div><p className="text-sm font-medium">{t}</p><p className="text-sm text-muted">{d}</p></div></li>)}</ol></Panel>
        </div>)}
    </>
  );
}
