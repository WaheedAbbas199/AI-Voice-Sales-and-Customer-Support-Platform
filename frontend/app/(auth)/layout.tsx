import Link from "next/link";
import { Wave } from "@/components/line-board";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(420px,520px)_1fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" className="flex items-center gap-2 text-[17px] font-semibold tracking-tight">
          <svg width="24" height="24" viewBox="0 0 26 26" aria-hidden><rect width="26" height="26" rx="6" className="fill-brand" />{[5, 9, 13, 17].map((x, i) => <rect key={x} x={x + 0.5} y={13 - [3, 7, 10, 5][i]} width="2.4" height={[6, 14, 20, 10][i]} rx="1.2" className="fill-[rgb(var(--brand-ink))]" />)}</svg>VoxDesk</Link>
        <div className="flex flex-1 items-center"><div className="w-full max-w-sm">{children}</div></div>
      </div>
      <aside className="relative hidden overflow-hidden bg-brand text-brand-ink lg:flex lg:flex-col lg:justify-end lg:p-14" aria-hidden>
        <div className="absolute inset-x-0 top-1/3 flex justify-center opacity-90 [&_span]:!bg-[rgb(var(--brand-ink))]/70 [&_span]:!w-[5px] [&_span.flex]:!gap-[6px] [&_span.flex]:!h-40" ><Wave active className="scale-[2.4]" /></div>
        <p className="relative max-w-md text-2xl font-semibold leading-snug tracking-tight">The agent reads your price list before it speaks, so a caller never hears a number you didn't set.</p>
        <p className="urdu relative mt-4 max-w-md text-lg opacity-90">آپ کی قیمتیں، آپ کا کیٹلاگ، اور ہر کال کا مکمل ریکارڈ۔</p>
      </aside>
    </div>
  );
}
