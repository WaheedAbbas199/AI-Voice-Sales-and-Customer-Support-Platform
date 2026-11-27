"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { Wave } from "@/components/line-board";
import { ThemeToggle } from "@/components/theme";
import { Button } from "@/components/ui/button";

const demo = [
  { who: "Caller", text: "Aurora Inverter AC ki qeemat kya hai?", ur: false },
  { who: "Agent", text: "Aurora Inverter AC ki qeemat PKR 124,999 hai. Yeh stock mein mojood hai.", ur: false, tag: "Read product record" },
  { who: "Caller", text: "What is the warranty on air conditioners?", ur: false },
  { who: "Agent", text: "Here is what our documentation says: Air conditioners carry a 3 year compressor warranty.", ur: false, tag: "Source: policies v1" },
  { who: "Caller", text: "مجھے کسی انسان سے بات کرنی ہے", ur: true },
  { who: "Agent", text: "جی ضرور۔ میں آپ کو ابھی ٹیم کے ایک رکن سے ملا رہا ہوں۔", ur: true, tag: "Human handoff" },
];
const steps = [
  ["The call arrives", "The number identifies your business, and the caller is matched to a customer if you already know them."],
  ["The agent introduces itself as an AI", "Every call opens with that disclosure, in the caller's language."],
  ["Answers come from your data", "Prices and stock are read from product records. Policies come from documents you uploaded. If neither has the answer, it says so."],
  ["The CRM updates itself", "Name, email, interest, a lead class, a summary and a follow-up are saved without anyone typing."],
  ["A person takes over when needed", "Complaints, requests for a human and opt-outs are handled by rules, not by a model's mood."],
];
const rules = [
  ["Opt-out is permanent", "Say the words once and the number goes on the do-not-call list. Campaigns check that list before every dial."],
  ["Calling hours are enforced", "Outgoing campaigns stay inside the hours you set for your timezone. There is no override outside simulations."],
  ["No invented numbers", "If a language model writes a price that isn't in your catalog, the reply is replaced with the verified one."],
  ["Simulations are labelled", "Until a phone provider is connected, every call is marked as a simulation, everywhere it appears."],
  ["Every change is logged", "Roles limit who can edit, and the audit log records who did."],
];

export default function Landing() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2 text-[17px] font-semibold tracking-tight">
          <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden><rect width="26" height="26" rx="6" className="fill-brand" />{[5, 9, 13, 17].map((x, i) => <rect key={x} x={x + 0.5} y={13 - [3, 7, 10, 5][i]} width="2.4" height={[6, 14, 20, 10][i]} rx="1.2" className="fill-[rgb(var(--brand-ink))]" />)}</svg>VoxDesk</Link>
        <nav className="hidden items-center gap-7 text-sm md:flex" aria-label="Sections"><a href="#how" className="text-muted hover:text-ink">How a call works</a><a href="#languages" className="text-muted hover:text-ink">Urdu and English</a><a href="#rules" className="text-muted hover:text-ink">Built-in rules</a><a href="#local" className="text-muted hover:text-ink">Run it locally</a></nav>
        <div className="flex items-center gap-2"><ThemeToggle /><Link href="/login"><Button variant="ghost">Sign in</Button></Link><Link href="/register" className="hidden sm:block"><Button>Create workspace</Button></Link></div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-12 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
          <div className="self-center">
            <h1 className="text-[44px] font-semibold leading-[1.04] tracking-[-0.035em] sm:text-[56px]">Every call answered, every price read from your catalog.</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">VoxDesk answers incoming calls and places outgoing ones in Urdu and English. It checks your product records before it speaks, writes the result into a built-in CRM, and passes the call to a person when it should.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link href="/register"><Button size="lg">Create a workspace</Button></Link><Link href="/login"><Button size="lg" variant="outline">Open the console</Button></Link></div>
            <p className="mt-5 text-sm text-muted">Runs on a laptop with 8 GB of RAM and no GPU. No paid keys needed to start.</p>
          </div>
          <div className="overflow-hidden rounded-pan border border-line bg-panel" aria-label="Example call">
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5"><span className="flex items-center gap-2 text-sm font-medium"><span className="relative grid h-5 w-5 place-items-center"><span className="absolute inset-0 animate-ring rounded-full" /><span className="h-2 w-2 rounded-full bg-live" /></span>Line 1, incoming</span><Wave active className="scale-90" /></div>
            <ol className="space-y-3 p-4">
              {demo.map((m, i) => (
                <motion.li key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.7, duration: 0.35 }} className={`flex ${m.who === "Caller" ? "justify-end" : ""}`}>
                  <div className={`max-w-[88%] rounded-pan px-3.5 py-2 text-sm leading-relaxed ${m.who === "Caller" ? "bg-inbound/10" : "border border-line bg-sunk"}`}>
                    <p className={m.ur ? "urdu text-right text-[15px]" : ""} dir={m.ur ? "rtl" : undefined}>{m.text}</p>
                    {m.tag && <p className="mt-1 text-[11px] font-medium text-brand">{m.tag}</p>}
                  </div>
                </motion.li>))}
            </ol>
            <p className="border-t border-line px-4 py-2 text-xs text-muted">A sample conversation. In the product, every line is saved to the call record.</p>
          </div>
        </section>

        <section id="how" className="border-y border-line bg-panel">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <h2 className="max-w-2xl text-3xl font-semibold tracking-[-0.02em]">What happens on a call</h2>
            <ol className="mt-10 grid gap-x-8 gap-y-0 md:grid-cols-5">{steps.map(([t, d], i) => (
              <li key={t} className="border-t border-line pt-4 md:pb-2"><span className="text-sm font-semibold text-brand tabular-nums">{i + 1}</span><h3 className="mt-2 font-semibold leading-snug">{t}</h3><p className="mt-2 text-sm leading-relaxed text-muted">{d}</p></li>))}</ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div><h2 className="text-3xl font-semibold tracking-[-0.02em]">One conversation engine for both directions</h2>
              <p className="mt-4 leading-relaxed text-muted">Incoming and outgoing calls are different workflows on the same brain. Customer lookup, product answers, document search, lead scoring and handoff exist once, so an improvement helps every call. Phone providers plug in through an adapter, so changing provider never touches the agent.</p></div>
            <svg viewBox="0 0 520 250" role="img" aria-label="Incoming and outgoing calls both feed one conversation engine, which uses the CRM, product records and documents" className="w-full">
              <g className="fill-none stroke-line" strokeWidth="1.5"><path d="M130 52H210V125" /><path d="M130 198H210V125" /><path d="M210 125H260" /><path d="M370 125H400" /></g>
              <g fontSize="13" className="fill-ink" fontFamily="inherit">
                <rect x="10" y="30" width="120" height="44" rx="6" className="fill-inbound/15 stroke-inbound" /><text x="70" y="57" textAnchor="middle">Incoming call</text>
                <rect x="10" y="176" width="120" height="44" rx="6" className="fill-outbound/15 stroke-outbound" /><text x="70" y="203" textAnchor="middle">Outgoing call</text>
                <rect x="260" y="85" width="110" height="80" rx="6" className="fill-brand/15 stroke-brand" /><text x="315" y="120" textAnchor="middle" fontWeight="600">Conversation</text><text x="315" y="138" textAnchor="middle" fontWeight="600">engine</text>
                <rect x="400" y="30" width="110" height="36" rx="6" className="fill-sunk stroke-line" /><text x="455" y="53" textAnchor="middle">CRM</text>
                <rect x="400" y="107" width="110" height="36" rx="6" className="fill-sunk stroke-line" /><text x="455" y="130" textAnchor="middle">Product records</text>
                <rect x="400" y="184" width="110" height="36" rx="6" className="fill-sunk stroke-line" /><text x="455" y="207" textAnchor="middle">Documents</text></g>
              <g className="fill-none stroke-line" strokeWidth="1.5"><path d="M370 110L400 48" /><path d="M370 140L400 202" /></g>
            </svg>
          </div>
        </section>

        <section id="languages" className="border-y border-line bg-panel">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 lg:grid-cols-[1fr_1.2fr]">
            <div><h2 className="text-3xl font-semibold tracking-[-0.02em]">Urdu, Roman Urdu and English in the same call</h2><p className="mt-4 leading-relaxed text-muted">The agent notices which script a caller uses and replies in kind. Transcripts render Urdu in Nastaliq, right to left, next to English lines. Voice quality for Urdu depends on the speech models you install, so test them with your own callers before launch.</p></div>
            <dl className="divide-y divide-line rounded-pan border border-line">
              {[["Urdu script", "اس کی قیمت کتنی ہے؟", "ur"], ["Roman Urdu", "Iski qeemat kya hai?", ""], ["English", "How much does it cost?", ""]].map(([l, t, c]) => <div key={l} className="grid grid-cols-[110px_1fr] items-center gap-4 px-4 py-3"><dt className="text-sm text-muted">{l}</dt><dd className={c ? "urdu text-lg" : "text-[17px]"}>{t}</dd></div>)}</dl>
          </div>
        </section>

        <section id="rules" className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="text-3xl font-semibold tracking-[-0.02em]">Rules the platform enforces for you</h2>
          <dl className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">{rules.map(([t, d]) => <div key={t} className="border-t border-line pt-4"><dt className="font-semibold">{t}</dt><dd className="mt-1.5 text-sm leading-relaxed text-muted">{d}</dd></div>)}</dl>
        </section>

        <section id="local" className="border-t border-line bg-panel">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <h2 className="text-3xl font-semibold tracking-[-0.02em]">Start on the laptop you have</h2>
            <div className="mt-6 grid gap-10 lg:grid-cols-2">
              <p className="leading-relaxed text-muted">The default setup needs only Python and Node. Add Ollama with a small Qwen model and Faster-Whisper when you want local language and speech. On a CPU-only machine calls run turn by turn, not as overlapping real-time speech. Phone lines connect later through a provider such as Twilio, and until then every call is a labelled simulation.</p>
              <pre className="overflow-x-auto rounded-pan border border-line bg-sunk p-4 text-[13px] leading-relaxed"><code>{`alembic upgrade head
python -m scripts.seed_demo
uvicorn app.main:app --reload

npm install
npm run dev`}</code></pre>
            </div>
            <div className="mt-10"><Link href="/register"><Button size="lg">Create a workspace</Button></Link></div>
          </div>
        </section>
      </main>
      <footer className="border-t border-line px-5 py-8 text-center text-sm text-muted">VoxDesk. AI voice sales and support with a built-in CRM.</footer>
    </div>
  );
}
