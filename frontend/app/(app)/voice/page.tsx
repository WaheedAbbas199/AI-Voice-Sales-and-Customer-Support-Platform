"use client";
import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Mic, Square, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { api, API_URL, tokens } from "@/lib/api";
import { isUrdu } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form";
import { Chip, ErrorState, PageHeader, Panel, Skeleton } from "@/components/ui/bits";

function Row({ title, provider, ok, detail, how }: { title: string; provider: string; ok: boolean; detail: string; how: string }) {
  return (
    <div className="grid gap-2 border-b border-line/70 px-4 py-4 last:border-0 md:grid-cols-[170px_1fr]">
      <div><p className="text-sm font-medium">{title}</p><div className="mt-1"><Chip value={ok ? "done" : "low"} label={ok ? `${provider} ready` : provider === "null" ? "Not installed" : `${provider} unavailable`} /></div></div>
      <div className="text-sm"><p>{detail}</p><p className="mt-1 text-muted">{how}</p></div>
    </div>
  );
}

export default function Voice() {
  const s = useQuery({ queryKey: ["voice-status"], queryFn: () => api<any>("/voice/status") });
  const [rec, setRec] = useState(false); const [out, setOut] = useState(""); const mr = useRef<MediaRecorder | null>(null); const chunks = useRef<Blob[]>([]);
  const [tts, setTts] = useState("السلام علیکم، میں آپ کی کیا مدد کر سکتا ہوں؟ / Hello, how can I help you today?");
  const record = async () => {
    if (rec) { mr.current?.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); const r = new MediaRecorder(stream); mr.current = r; chunks.current = [];
      r.ondataavailable = (e) => chunks.current.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop()); setRec(false);
        const fd = new FormData(); fd.append("file", new Blob(chunks.current, { type: "audio/webm" }), "test.webm");
        try { const res = await fetch(`${API_URL}/api/v1/voice/transcribe`, { method: "POST", headers: { Authorization: `Bearer ${tokens.access()}` }, body: fd }); const d = await res.json();
          if (!res.ok) { setOut(""); toast.info(d.detail?.message ?? d.detail ?? "Transcription failed"); } else setOut(`${d.text} (${d.language})`); } catch { toast.error("Can't reach the server."); }
      };
      r.start(); setRec(true);
    } catch { toast.error("Microphone access was blocked. Allow it in your browser settings."); }
  };
  const speak = () => { if (!("speechSynthesis" in window)) return toast.error("This browser has no speech voices."); window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(tts); u.lang = isUrdu(tts) ? "ur-PK" : "en-US"; window.speechSynthesis.speak(u); };
  if (s.isError) return <ErrorState message={(s.error as Error).message} retry={() => s.refetch()} />;
  const d = s.data;
  return (
    <>
      <PageHeader title="Voice settings" description="What is installed to hear and speak. The agent works without any of this in text mode, and uses your browser's voice for tests." />
      <Panel>{!d ? <div className="space-y-3 p-4"><Skeleton className="h-16" /><Skeleton className="h-16" /><Skeleton className="h-16" /></div> : (<>
        <Row title="Language model" provider={d.llm.provider} ok={d.llm.healthy} detail={d.llm.provider === "ollama" ? `Local model ${d.llm.model}.` : "Rule-based replies from your product and document data. No model is loaded."} how="To use a local model: install Ollama, run `ollama pull qwen3:1.7b`, set LLM_PROVIDER=ollama. Replies are fact-checked against your data before they are spoken." />
        <Row title="Speech to text" provider={d.stt.provider} ok={d.stt.available} detail={d.stt.available ? `Faster-Whisper ${d.stt.model}, CPU, INT8.` : "Server transcription is off. The test console uses your browser's speech recognition instead."} how="Install with `pip install faster-whisper` and set STT_PROVIDER=faster_whisper. Test English and Urdu accuracy yourself before relying on it." />
        <Row title="Text to speech" provider={d.tts.provider} ok={d.tts.available} detail={d.tts.available ? "Local Piper voice." : "Server voice is off. Replies are read by your browser's voices."} how="Set TTS_PIPER_BINARY and PIPER_VOICE for a local English voice. Urdu voices must be tested for quality and licence before commercial use." />
        <Row title="Telephony" provider={d.telephony.provider} ok={!d.telephony.simulation} detail={d.telephony.simulation ? "Simulation only. No call reaches a phone network." : "A real provider is configured."} how="See Telephony settings for the go-live checklist." />
      </>)}</Panel>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Panel className="p-4"><h2 className="text-sm font-semibold">Listen test</h2><p className="mt-1 text-sm text-muted">Record a few seconds and see what the server transcribes.</p>
          <Button className="mt-4" variant={rec ? "danger" : "outline"} onClick={record}>{rec ? <><Square className="h-4 w-4" />Stop and transcribe</> : <><Mic className="h-4 w-4" />Record</>}</Button>{out && <p className="mt-4 rounded-ctl bg-sunk p-3 text-sm">{out}</p>}</Panel>
        <Panel className="p-4"><h2 className="text-sm font-semibold">Speak test</h2><p className="mt-1 text-sm text-muted">Hear how your browser pronounces Urdu and English.</p>
          <Textarea className="mt-3" value={tts} onChange={(e) => setTts(e.target.value)} aria-label="Text to speak" /><Button className="mt-3" variant="outline" onClick={speak}><Volume2 className="h-4 w-4" />Speak</Button></Panel>
      </div>
      <p className="mt-6 max-w-3xl text-sm text-muted">On an 8 GB CPU-only laptop, calls run turn by turn: the caller speaks, the system transcribes, replies and speaks back. Real-time overlapping conversation needs a faster machine or a cloud speech provider.</p>
    </>
  );
}
