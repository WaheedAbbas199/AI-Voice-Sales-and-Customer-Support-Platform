"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { useAuth } from "@/lib/auth";

export default function Register() {
  const { register } = useAuth(); const router = useRouter();
  const [f, setF] = useState({ organization_name: "", full_name: "", email: "", password: "" }); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setErr(""); try { await register(f); router.replace("/dashboard"); } catch (x: any) { setErr(x.message); } finally { setBusy(false); } };
  return (
    <form onSubmit={submit} className="space-y-4">
      <div><h1 className="text-[28px] font-semibold tracking-[-0.02em]">Create your workspace</h1><p className="mt-1.5 text-sm text-muted">You become the owner. Invite your team afterwards.</p></div>
      <Field label="Business name"><Input required minLength={2} value={f.organization_name} onChange={set("organization_name")} /></Field>
      <Field label="Your name"><Input required minLength={2} autoComplete="name" value={f.full_name} onChange={set("full_name")} /></Field>
      <Field label="Work email"><Input type="email" required autoComplete="email" value={f.email} onChange={set("email")} /></Field>
      <Field label="Password" help="At least 8 characters."><Input type="password" required minLength={8} autoComplete="new-password" value={f.password} onChange={set("password")} /></Field>
      {err && <p className="rounded-ctl bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">{err}</p>}
      <Button type="submit" size="lg" className="w-full" loading={busy}>Create workspace</Button>
      <p className="text-sm text-muted">Already have one? <Link href="/login" className="font-medium text-brand hover:underline">Sign in</Link></p>
    </form>
  );
}
