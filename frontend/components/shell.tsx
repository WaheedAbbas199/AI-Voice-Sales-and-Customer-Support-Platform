"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Activity, BarChart3, Bell, BookOpen, Building2, CalendarClock, ClipboardList, Contact, Cpu, FileClock, Headset, KanbanSquare, LayoutGrid, LifeBuoy,
  LogOut, Megaphone, Menu, MessageSquareText, Mic, Package, PhoneCall, PhoneIncoming, PhoneOutgoing, PlugZap, Radio, ScrollText, ShieldCheck, Tags, Users, UserCog, X, Inbox,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme";
import { Spinner } from "./ui/bits";
import { Button } from "./ui/button";

type Item = { href: string; label: string; icon: any; min?: "manager" | "admin" };
const NAV: { group: string; items: Item[] }[] = [
  { group: "Overview", items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutGrid }] },
  { group: "Calls", items: [
    { href: "/monitor/incoming", label: "Incoming calls", icon: PhoneIncoming }, { href: "/monitor/outgoing", label: "Outgoing calls", icon: PhoneOutgoing },
    { href: "/campaigns", label: "Campaigns", icon: Megaphone }, { href: "/calls", label: "Call history", icon: FileClock }, { href: "/transcripts", label: "Transcripts", icon: MessageSquareText } ] },
  { group: "CRM", items: [
    { href: "/customers", label: "Customers", icon: Contact }, { href: "/leads", label: "Leads", icon: Users }, { href: "/pipeline", label: "Pipeline", icon: KanbanSquare },
    { href: "/products", label: "Products", icon: Package }, { href: "/categories", label: "Categories", icon: Tags }, { href: "/followups", label: "Follow-ups", icon: CalendarClock },
    { href: "/inquiries", label: "Inquiries", icon: Inbox }, { href: "/support-cases", label: "Support cases", icon: LifeBuoy }, { href: "/sales-reps", label: "Sales reps", icon: Headset } ] },
  { group: "AI", items: [
    { href: "/agents", label: "AI agents", icon: Cpu }, { href: "/knowledge", label: "Knowledge base", icon: BookOpen }, { href: "/voice", label: "Voice settings", icon: Mic }, { href: "/inbound", label: "Inbound numbers", icon: PhoneCall } ] },
  { group: "Insight", items: [{ href: "/analytics", label: "Analytics", icon: BarChart3 }, { href: "/notifications", label: "Notifications", icon: Bell }] },
  { group: "Administration", items: [
    { href: "/settings/organization", label: "Organization", icon: Building2, min: "admin" }, { href: "/settings/providers", label: "Providers", icon: PlugZap, min: "admin" },
    { href: "/settings/telephony", label: "Telephony", icon: Radio, min: "admin" }, { href: "/admin/users", label: "Users and roles", icon: UserCog, min: "admin" },
    { href: "/suppression", label: "Opt-out list", icon: ShieldCheck }, { href: "/admin/audit", label: "Audit logs", icon: ScrollText, min: "admin" }, { href: "/admin", label: "System status", icon: ShieldCheck, min: "admin" } ] },
];

function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5 px-4 py-4">
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden><rect width="26" height="26" rx="6" className="fill-brand" />
        {[5, 9, 13, 17].map((x, i) => <rect key={x} x={x + 0.5} y={13 - [3, 7, 10, 5][i]} width="2.4" height={[6, 14, 20, 10][i]} rx="1.2" className="fill-[rgb(var(--brand-ink))]" />)}</svg>
      <span className="text-[17px] font-semibold tracking-tight">VoxDesk</span>
    </Link>
  );
}

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const { can } = useAuth();
  const active = (h: string) => path === h || (h !== "/admin" && h !== "/dashboard" && path.startsWith(h + "/"));
  return (
    <nav className="flex-1 overflow-y-auto px-2.5 pb-6 scroll-thin" aria-label="Main">
      {NAV.map((g) => {
        const items = g.items.filter((i) => !i.min || can(i.min));
        if (!items.length) return null;
        return (
          <div key={g.group} className="mt-4 first:mt-0">
            <p className="px-2.5 pb-1 text-xs font-medium text-muted">{g.group}</p>
            {items.map((i) => (
              <Link key={i.href} href={i.href} onClick={onNavigate} aria-current={active(i.href) ? "page" : undefined}
                className={cn("flex items-center gap-2.5 rounded-ctl px-2.5 py-[7px] text-[13.5px] text-ink/80 hover:bg-sunk", active(i.href) && "bg-brand/10 font-semibold text-brand")}>
                <i.icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />{i.label}
              </Link>
            ))}
          </div>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);
  useEffect(() => setOpen(false), [path]);
  const status = useQuery({ queryKey: ["voice-status"], queryFn: () => api<any>("/voice/status"), enabled: !!user, staleTime: 60_000 });
  const unread = useQuery({ queryKey: ["notif-unread"], queryFn: () => api<any>("/notifications", { query: { unread: true } }), enabled: !!user, refetchInterval: 30_000 });
  if (loading || !user) return <div className="grid h-screen place-items-center"><Spinner className="h-6 w-6" /></div>;
  const sim = status.data?.telephony?.simulation !== false;
  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="hidden w-[236px] shrink-0 flex-col border-r border-line bg-panel lg:flex"><Brand /><Nav /></aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden"><div className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[260px] flex-col border-r border-line bg-panel"><div className="flex items-center justify-between pr-2"><Brand /><Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-4 w-4" /></Button></div><Nav onNavigate={() => setOpen(false)} /></aside></div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-panel px-4">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></Button>
          <div className="min-w-0 flex-1 truncate text-sm font-medium">{user.organization?.name}</div>
          {sim && <span className="hidden items-center gap-1.5 rounded-full bg-live/20 px-2.5 py-1 text-xs font-medium sm:inline-flex" title="Calls are simulated and never reach a phone network"><Activity className="h-3 w-3" />Simulation mode: no real phone calls</span>}
          <Link href="/notifications" className="relative rounded-ctl p-2 text-muted hover:bg-sunk hover:text-ink" aria-label={`Notifications, ${unread.data?.items?.length ?? 0} unread`}>
            <Bell className="h-[18px] w-[18px]" />{!!unread.data?.items?.length && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-danger" />}</Link>
          <ThemeToggle />
          <div className="hidden text-right leading-tight sm:block"><p className="text-[13px] font-medium">{user.full_name}</p><p className="text-xs capitalize text-muted">{user.role}</p></div>
          <Button variant="ghost" size="icon" onClick={logout} aria-label="Sign out"><LogOut className="h-4 w-4" /></Button>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto scroll-thin"><div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">{children}</div></main>
      </div>
    </div>
  );
}
