"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { useAuth } from "@/lib/auth";

export default function Login() {
  const { login, user } = useAuth(); const router = useRouter();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { if (user) router.replace("/dashboard"); }, [user, router]);
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setErr(""); try { await login(email, password); router.replace("/dashboard"); } catch (x: any) { setErr(x.message); } finally { setBusy(false); } };
  return (
    <form onSubmit={submit} className="space-y-5">
      <div><h1 className="text-[28px] font-semibold tracking-[-0.02em]">Sign in</h1><p className="mt-1.5 text-sm text-muted">Open your call console.</p></div>
      <Field label="Email"><Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      <Field label="Password"><Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
      {err && <p className="rounded-ctl bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">{err}</p>}
      <Button type="submit" size="lg" className="w-full" loading={busy}>Sign in</Button>
      <p className="text-sm text-muted">New here? <Link href="/register" className="font-medium text-brand hover:underline">Create a workspace</Link></p>
    </form>
  );
}
