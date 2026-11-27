"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PhoneIncoming, PhoneOutgoing } from "lucide-react";
import { cn, fmtDur } from "@/lib/utils";

export type Lane = { id?: number; party: string; number?: string; direction: "inbound" | "outbound"; started_at?: string; seconds?: number; simulation?: boolean; line?: string };

export function Wave({ active, className }: { active: boolean; className?: string }) {
  return (
    <span className={cn("flex h-6 items-center gap-[3px]", className)} aria-hidden>
      {Array.from({ length: 18 }).map((_, i) => (
        <span key={i} className={cn("w-[3px] origin-center rounded-full", active ? "animate-wave bg-live" : "h-[3px] bg-line")}
          style={active ? { height: 24, animationDelay: `${(i * 97) % 700}ms`, animationDuration: `${900 + ((i * 53) % 500)}ms` } : undefined} />
      ))}
    </span>
  );
}

function useElapsed(start?: string, fixed?: number) {
  const [n, setN] = useState(fixed ?? 0);
  useEffect(() => {
    if (!start) return;
    const calc = () => Math.max(0, Math.floor((Date.now() - new Date(start.endsWith("Z") || start.includes("+") ? start : start + "Z").getTime()) / 1000));
    setN(calc()); const t = setInterval(() => setN(calc()), 1000); return () => clearInterval(t);
  }, [start]);
  return fixed !== undefined && !start ? fixed : n;
}

function LaneRow({ n, lane }: { n: number; lane?: Lane }) {
  const secs = useElapsed(lane?.started_at, lane?.seconds);
  const body = lane ? (
    <>
      <span className="relative grid h-7 w-7 place-items-center rounded-full bg-live/20"><span className="absolute inset-0 animate-ring rounded-full" />{lane.direction === "inbound" ? <PhoneIncoming className="h-3.5 w-3.5 text-inbound" /> : <PhoneOutgoing className="h-3.5 w-3.5 text-outbound" />}</span>
      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{lane.party}</span><span className="block truncate text-xs text-muted tabular-nums">{lane.number}{lane.simulation ? "  (simulation)" : ""}</span></span>
      <Wave active className="hidden sm:flex" />
      <span className="w-12 text-right text-sm tabular-nums">{fmtDur(secs)}</span>
    </>
  ) : (
    <>
      <span className="grid h-7 w-7 place-items-center"><span className="h-1.5 w-1.5 rounded-full bg-line" /></span>
      <span className="flex-1 text-sm text-muted">Open</span><Wave active={false} className="hidden sm:flex" /><span className="w-12" />
    </>
  );
  const cls = "flex items-center gap-3 border-b border-line/70 px-4 py-2.5 last:border-b-0";
  return (
    <li className={cn(cls, lane && "bg-live/[0.06]")}>
      <span className="w-12 text-xs font-medium text-muted">Line {n}</span>
      {lane?.id ? <Link href={`/calls/${lane.id}`} className="flex min-w-0 flex-1 items-center gap-3 hover:opacity-80">{body}</Link> : <div className="flex min-w-0 flex-1 items-center gap-3">{body}</div>}
    </li>
  );
}

export function LineBoard({ lanes, size = 6, title = "Line board" }: { lanes: Lane[]; size?: number; title?: string }) {
  const slots = Array.from({ length: Math.max(size, lanes.length) }, (_, i) => lanes[i]);
  return (
    <section className="overflow-hidden rounded-pan border border-line bg-panel" aria-label={title}>
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <h2 className="text-sm font-semibold">{title}</h2>
        <span className="text-xs text-muted tabular-nums">{lanes.length} of {slots.length} lines busy</span>
      </div>
      <ul>{slots.map((l, i) => <LaneRow key={l?.id ?? `open-${i}`} n={i + 1} lane={l} />)}</ul>
    </section>
  );
}
