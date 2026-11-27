import { Loader2, Inbox } from "lucide-react";
import { Button } from "./button";
import { cn, titleCase } from "@/lib/utils";

const TONES: Record<string, string> = {
  hot: "bg-danger/10 text-danger", warm: "bg-live/20 text-[rgb(var(--ink))]", cold: "bg-cold/15 text-cold", not_interested: "bg-muted/15 text-muted", invalid: "bg-muted/15 text-muted",
  new: "bg-sunk text-muted", contacted: "bg-inbound/10 text-inbound", qualified: "bg-ok/15 text-ok", won: "bg-ok/15 text-ok",
  open: "bg-live/20 text-[rgb(var(--ink))]", in_progress: "bg-inbound/10 text-inbound", resolved: "bg-ok/15 text-ok", closed: "bg-muted/15 text-muted", done: "bg-ok/15 text-ok", cancelled: "bg-muted/15 text-muted", answered: "bg-ok/15 text-ok",
  running: "bg-ok/15 text-ok", paused: "bg-live/20 text-[rgb(var(--ink))]", draft: "bg-sunk text-muted", stopped: "bg-danger/10 text-danger", completed: "bg-brand/10 text-brand", scheduled: "bg-inbound/10 text-inbound",
  in_stock: "bg-ok/15 text-ok", low_stock: "bg-live/20 text-[rgb(var(--ink))]", out_of_stock: "bg-danger/10 text-danger", preorder: "bg-inbound/10 text-inbound",
  inbound: "bg-inbound/10 text-inbound", outbound: "bg-outbound/10 text-outbound", handoff: "bg-live/20 text-[rgb(var(--ink))]", missed: "bg-danger/10 text-danger", failed: "bg-danger/10 text-danger",
  low: "bg-muted/15 text-muted", normal: "bg-sunk text-muted", high: "bg-live/20 text-[rgb(var(--ink))]", urgent: "bg-danger/10 text-danger",
  granted: "bg-ok/15 text-ok", denied: "bg-danger/10 text-danger", unknown: "bg-sunk text-muted", simulation: "bg-live/20 text-[rgb(var(--ink))]",
  owner: "bg-brand/10 text-brand", admin: "bg-brand/10 text-brand", manager: "bg-inbound/10 text-inbound", agent: "bg-sunk text-muted", viewer: "bg-sunk text-muted",
};
export function Chip({ value, label, className }: { value: string; label?: string; className?: string }) {
  if (!value) return <span className="text-muted">None</span>;
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", TONES[value] || "bg-sunk text-muted", className)}>{label ?? titleCase(value)}</span>;
}
export const Spinner = ({ className }: { className?: string }) => <Loader2 className={cn("h-4 w-4 animate-spin text-muted", className)} aria-label="Loading" />;
export const Skeleton = ({ className }: { className?: string }) => <div className={cn("animate-pulse rounded-ctl bg-line/50", className)} />;
export function Empty({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <Inbox className="h-7 w-7 text-muted" strokeWidth={1.5} />
      <p className="font-medium">{title}</p>
      {hint && <p className="max-w-sm text-sm text-muted">{hint}</p>}
      {action}
    </div>
  );
}
export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <p className="font-medium text-danger">Couldn't load this</p>
      <p className="max-w-md text-sm text-muted">{message}</p>
      {retry && <Button variant="outline" size="sm" onClick={retry}>Try again</Button>}
    </div>
  );
}
export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
export const Panel = ({ className, children }: { className?: string; children: React.ReactNode }) => <section className={cn("rounded-pan border border-line bg-panel", className)}>{children}</section>;
export function Pagination({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return <div className="px-4 py-3 text-xs text-muted">{total} {total === 1 ? "record" : "records"}</div>;
  return (
    <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-sm">
      <span className="text-muted">{(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total}</span>
      <div className="flex items-center gap-1">
        <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
        <span className="px-2 text-muted">Page {page} of {pages}</span>
        <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button>
      </div>
    </div>
  );
}
export function Stat({ label, value, sub, tone }: { label: string; value: React.ReactNode; sub?: string; tone?: string }) {
  return (
    <div className="px-5 py-4">
      <p className="text-[13px] text-muted">{label}</p>
      <p className={cn("mt-1 text-[28px] font-semibold leading-none tracking-tight tabular-nums", tone)}>{value}</p>
      {sub && <p className="mt-1.5 text-xs text-muted">{sub}</p>}
    </div>
  );
}
