import { cn, fmtDate, isUrdu } from "@/lib/utils";

export function Transcript({ messages }: { messages: any[] }) {
  if (!messages?.length) return <p className="p-6 text-sm text-muted">No conversation was recorded for this call.</p>;
  return (
    <ol className="space-y-3 p-4" aria-label="Transcript">
      {messages.map((m) => (
        <li key={m.id} className={cn("flex", m.role === "customer" ? "justify-end" : "justify-start")}>
          <div className={cn("max-w-[88%] rounded-pan px-3.5 py-2 text-sm leading-relaxed", m.role === "customer" ? "bg-inbound/10" : "border border-line bg-sunk")}>
            <p className="mb-0.5 text-[11px] text-muted">{m.role === "agent" ? "Agent" : "Caller"}, {fmtDate(m.created_at)}{m.meta?.interrupted ? ", interrupted the agent" : ""}</p>
            <p className={cn(isUrdu(m.text) && "urdu text-right text-[15px]")} dir={isUrdu(m.text) ? "rtl" : undefined}>{m.text}</p>
            {m.role === "agent" && m.intent && <p className="mt-1 text-[11px] text-muted">Intent: {m.intent.replace(/_/g, " ")}{m.meta?.tools?.length ? `, tools: ${m.meta.tools.map((t: any) => t.name).join(", ")}` : ""}{m.meta?.sources?.length ? `, sources: ${m.meta.sources.join(", ")}` : ""}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
