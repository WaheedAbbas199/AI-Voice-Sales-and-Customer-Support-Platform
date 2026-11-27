"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Mic, MicOff, PhoneOff, Send, Volume2, VolumeX, PhoneCall, VolumeOff } from "lucide-react";
import { toast } from "sonner";
import { api, type Page } from "@/lib/api";
import { cn, isUrdu } from "@/lib/utils";
import { Button } from "./ui/button";
import { Field, Input, Select, Switch } from "./ui/form";
import { Chip, Panel } from "./ui/bits";

type Msg = { role: "agent" | "customer"; text: string; intent?: string; tools?: any[]; sources?: string[] };

const TOOL_LABEL: Record<string, string> = { lookup_product: "Read product record", search_knowledge: "Searched knowledge base", create_inquiry: "Logged inquiry", create_followup: "Scheduled follow-up", create_support_case: "Opened support case", update_support_case: "Updated support case", record_opt_out: "Added to opt-out list", request_handoff: "Requested human handoff" };

export function CallConsole({ direction, onChange }: { direction: "inbound" | "outbound"; onChange?: () => void }) {
  const qc = useQueryClient();
  const [call, setCall] = useState<any>(null); const [msgs, setMsgs] = useState<Msg[]>([]); const [ended, setEnded] = useState<any>(null);
  const [text, setText] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const [to, setTo] = useState(""); const [from, setFrom] = useState("0300 5551234"); const [leadId, setLeadId] = useState(""); const [ignoreHours, setIgnoreHours] = useState(true);
  const [speak, setSpeak] = useState(true); const [interrupted, setInterrupted] = useState(false); const [listening, setListening] = useState(false); const [micLang, setMicLang] = useState("en-US");
  const [signals, setSignals] = useState<any>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const warnedUrduVoiceRef = useRef(false);
  const recRef = useRef<MediaRecorder | null>(null); const streamRef = useRef<MediaStream | null>(null); const endRef = useRef<HTMLDivElement>(null);
  const supportsMic = typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";
  const supportsTts = typeof window !== "undefined" && "speechSynthesis" in window;

  const numbers = useQuery({ queryKey: ["inbound-numbers", "all"], queryFn: () => api<Page<any>>("/inbound-numbers", { query: { page_size: 100 } }), enabled: direction === "inbound" });
  const leads = useQuery({ queryKey: ["leads", "callable"], queryFn: () => api<Page<any>>("/leads", { query: { page_size: 200 } }), enabled: direction === "outbound" });
  useEffect(() => { if (direction === "inbound" && !to && numbers.data?.items[0]) setTo(numbers.data.items[0].phone_number); }, [numbers.data, direction, to]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs]);

  useEffect(() => {
    if (!supportsTts) return;
    const loadVoices = () => setAvailableVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
  }, [supportsTts]);

  useEffect(() => () => {
    if (recRef.current?.state === "recording") recRef.current.stop();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    if (supportsTts) window.speechSynthesis.cancel();
  }, [supportsTts]);

  const say = (t: string) => {
    if (!speak || !supportsTts) return;

    const urdu = isUrdu(t);
    const voices = availableVoices.length
      ? availableVoices
      : window.speechSynthesis.getVoices();

    const voice = urdu
      ? voices.find((v) => v.lang.toLowerCase() === "ur-pk") ||
        voices.find((v) => v.lang.toLowerCase().startsWith("ur"))
      : voices.find((v) => v.lang.toLowerCase() === "en-us") ||
        voices.find((v) => v.lang.toLowerCase().startsWith("en"));

    window.speechSynthesis.cancel();

    if (urdu && !voice) {
      if (!warnedUrduVoiceRef.current) {
        toast.error("No Urdu speech voice is installed in your browser/Windows. Install an Urdu voice, then reload VoxDesk.");
        warnedUrduVoiceRef.current = true;
      }
      return;
    }

    const u = new SpeechSynthesisUtterance(t);
    u.lang = urdu ? "ur-PK" : "en-US";
    if (voice) u.voice = voice;
    u.rate = 1.02;
    window.speechSynthesis.speak(u);
  };

  const refreshSignals = async (id: number) => { try { setSignals((await api<any>(`/calls/${id}`)).signals); } catch {} };

  const start = async () => {
    setBusy(true); setErr(""); setEnded(null); setMsgs([]); setSignals(null);
    try {
      const d = direction === "inbound"
        ? await api<any>("/calls/simulate/inbound", { body: { to_number: to, from_number: from } })
        : await api<any>("/calls/simulate/outbound", { body: { lead_id: Number(leadId), ignore_calling_hours: ignoreHours } });
      setCall(d.call); setMsgs([{ role: "agent", text: d.greeting, intent: "greeting" }]); say(d.greeting); onChange?.(); qc.invalidateQueries({ queryKey: ["calls"] });
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  };
  const finish = async (r?: any) => { if (!call) return; const res = await api<any>(`/calls/${call.id}/end`, { body: {} }).catch(() => null); setEnded(res ?? r); setCall(null); onChange?.(); qc.invalidateQueries(); };
  const apply = async (r: any) => {
    setMsgs((m) => [...m, { role: "agent", text: r.reply, intent: r.intent, tools: r.tools, sources: r.sources }]); say(r.reply);
    if (r.end_call) await finish(r); else refreshSignals(call.id);
  };
  const send = async (t = text, fromMic = false) => {
    const v = t.trim(); if (!v || !call || (busy && !fromMic)) return;
    setText(""); setBusy(true); setMsgs((m) => [...m, { role: "customer", text: v }]);
    try { await apply(await api<any>(`/calls/${call.id}/turn`, { body: { text: v, interrupted } })); setInterrupted(false); } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };
  const silence = async () => { if (!call) return; setBusy(true); try { await apply(await api<any>(`/calls/${call.id}/silence`, { method: "POST" })); } catch (e: any) { toast.error(e.message); } finally { setBusy(false); } };
  const mic = async () => {
    if (listening) {
      if (recRef.current?.state === "recording") recRef.current.stop();
      return;
    }
    if (!supportsMic || !call || busy) return;

    try {
      if (supportsTts) window.speechSynthesis.cancel();

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : undefined;
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      const chunks: BlobPart[] = [];
      recRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };

      recorder.onerror = () => {
        setListening(false);
        setBusy(false);
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        toast.error("Microphone recording failed. Please try again or type instead.");
      };

      recorder.onstop = async () => {
        setListening(false);
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;

        const audio = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        if (!audio.size) {
          toast.error("No audio was recorded. Please try again.");
          return;
        }

        const form = new FormData();
        form.append("file", audio, "recording.webm");
        form.append("language", micLang.startsWith("ur") ? "ur" : "en");

        setBusy(true);
        try {
          const result = await api<{ text?: string }>("/voice/transcribe", { form });
          const transcript = result.text?.trim();
          if (!transcript) {
            toast.error("No speech was detected. Please try again.");
            return;
          }
          await send(transcript, true);
        } catch (e: any) {
          toast.error(e.message || "Could not transcribe the recording. Please try again.");
        } finally {
          setBusy(false);
        }
      };

      setListening(true);
      recorder.start();
      toast.info("Listening… Click the microphone again when you finish speaking.");
    } catch (e: any) {
      setListening(false);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      const message = e?.name === "NotAllowedError"
        ? "Microphone access was blocked. Allow microphone access in your browser."
        : e?.name === "NotFoundError"
          ? "No microphone was found. Connect a microphone or type instead."
          : e?.message || "Could not start the microphone.";
      toast.error(message);
    }
  };

  const canStart = direction === "inbound" ? !!to && from.length >= 5 : !!leadId;
  return (
    <Panel className="flex flex-col">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <h2 className="text-sm font-semibold">{direction === "inbound" ? "Take a test incoming call" : "Place a test outgoing call"}</h2>
        <Chip value="simulation" label="Simulation: no phone network" />
      </div>
      {!call ? (
        <div className="space-y-4 p-4">
          {direction === "inbound" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Number being called">{numbers.data?.items.length ? <Select value={to} onChange={(e) => setTo(e.target.value)}>{numbers.data.items.map((n) => <option key={n.id} value={n.phone_number}>{n.phone_number} {n.label && `(${n.label})`}</option>)}</Select> : <p className="text-sm text-muted">Add an inbound number first on the <Link className="text-brand underline" href="/inbound">Inbound numbers</Link> page.</p>}</Field>
              <Field label="Caller's number" help="Use a customer's number to see the agent recognise them."><Input value={from} onChange={(e) => setFrom(e.target.value)} inputMode="tel" /></Field>
            </div>
          ) : (
            <div className="space-y-3">
              <Field label="Lead to call"><Select value={leadId} onChange={(e) => setLeadId(e.target.value)}><option value="">Choose a lead</option>{leads.data?.items.map((l) => <option key={l.id} value={l.id}>{l.full_name} ({l.phone}) {l.status !== "new" ? `, ${l.status.replace("_", " ")}` : ""}</option>)}</Select></Field>
              <label className="flex items-center gap-3 text-sm"><Switch checked={ignoreHours} onCheckedChange={setIgnoreHours} label="Ignore calling hours" />Ignore calling hours for this simulation. Real campaigns can never do this.</label>
            </div>
          )}
          {err && <p className="rounded-ctl bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">{err}</p>}
          {ended && (
            <div className="rounded-ctl border border-line bg-sunk p-3 text-sm">
              <div className="mb-1 flex items-center gap-2 font-medium">Call finished {ended.lead_class && <Chip value={ended.lead_class} />}</div>
              <p className="text-muted">{ended.summary}</p>
              {ended.call?.id && <Link href={`/calls/${ended.call.id}`} className="mt-2 inline-block text-brand hover:underline">Open the full record</Link>}
            </div>
          )}
          <Button onClick={start} loading={busy} disabled={!canStart}><PhoneCall className="h-4 w-4" />{direction === "inbound" ? "Receive call" : "Place call"}</Button>
        </div>
      ) : (
        <div className="grid min-h-[420px] 2xl:grid-cols-[minmax(0,1fr)_230px]">
          <div className="flex min-h-0 min-w-0 flex-col">
            <div className="flex items-center gap-2 border-b border-line px-4 py-2 text-sm"><span className="font-medium">{call.party_name}</span><span className="text-muted tabular-nums">{call.party_number}</span><Chip value={call.direction} /></div>
            <div className="max-h-[380px] flex-1 space-y-3 overflow-y-auto p-4 scroll-thin" role="log" aria-live="polite" aria-label="Call transcript">
              {msgs.map((m, i) => (
                <div key={i} className={cn("flex", m.role === "customer" ? "justify-end" : "justify-start")}>
                  <div className={cn("max-w-[85%] rounded-pan px-3.5 py-2 text-sm leading-relaxed", m.role === "customer" ? "bg-inbound/10" : "border border-line bg-sunk")}>
                    <p className={cn(isUrdu(m.text) && "urdu text-right text-[15px]")} dir={isUrdu(m.text) ? "rtl" : undefined}>{m.text}</p>
                    {m.role === "agent" && (m.tools?.length || m.sources?.length || m.intent) ? (
                      <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] text-muted">
                        {m.intent && <span className="rounded bg-panel px-1.5 py-0.5">Intent: {m.intent.replace(/_/g, " ")}</span>}
                        {m.tools?.map((t, k) => <span key={k} className="rounded bg-brand/10 px-1.5 py-0.5 text-brand">{TOOL_LABEL[t.name] ?? t.name}</span>)}
                        {m.sources?.slice(0, 2).map((s, k) => <span key={k} className="rounded bg-panel px-1.5 py-0.5">Source: {s}</span>)}
                      </div>) : null}
                  </div>
                </div>
              ))}
              <div ref={endRef} />
            </div>
            <div className="space-y-2 border-t border-line p-3">
              <div className="flex gap-2">
                <Button variant={listening ? "danger" : "outline"} size="icon" className="h-9 w-9" onClick={mic} disabled={!supportsMic || busy} aria-label={listening ? "Stop listening" : "Speak to the agent"} title={supportsMic ? "Click to start recording, then click again to transcribe" : "Microphone recording is not supported in this browser. Type instead."}>{listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}</Button>
                <Input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Type what the caller says, in English, Urdu or Roman Urdu" aria-label="Caller says" />
                <Button onClick={() => send()} disabled={!text.trim() || busy} aria-label="Send"><Send className="h-4 w-4" /></Button>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
                <label className="flex items-center gap-1.5">Mic language<Select className="h-7 w-auto py-0 text-xs" value={micLang} onChange={(e) => setMicLang(e.target.value)} aria-label="Microphone language"><option value="en-US">English</option><option value="ur-PK">Urdu</option></Select></label>
                <button className="flex items-center gap-1.5 hover:text-ink" onClick={() => { setSpeak(!speak); if (supportsTts) window.speechSynthesis.cancel(); }} disabled={!supportsTts}>{speak && supportsTts ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}{!supportsTts ? "No browser voice" : speak ? "Reading replies aloud" : "Replies muted"}</button>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={interrupted} onChange={(e) => setInterrupted(e.target.checked)} />Next line interrupts the agent</label>
                <button className="flex items-center gap-1.5 hover:text-ink" onClick={silence} disabled={busy}><VolumeOff className="h-3.5 w-3.5" />Caller is silent</button>
              </div>
            </div>
          </div>
          <aside className="border-t border-line bg-sunk/50 p-4 text-sm 2xl:border-l 2xl:border-t-0">
            <p className="font-medium">Lead signals</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">{signals?.score ?? 0}</p>
            <p className="text-xs text-muted">Hot from 60, warm from 30.</p>
            <ul className="mt-3 space-y-1 text-xs">{(signals?.events ?? []).map((e: string) => <li key={e} className="rounded bg-panel px-2 py-1">{e.replace(/_/g, " ")}</li>)}{!signals?.events?.length && <li className="text-muted">No signals yet</li>}</ul>
            <Button variant="danger" className="mt-5 w-full" onClick={() => finish()}><PhoneOff className="h-4 w-4" />End call</Button>
          </aside>
        </div>
      )}
    </Panel>
  );
}
