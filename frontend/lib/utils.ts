import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export const cn = (...i: ClassValue[]) => twMerge(clsx(i));
export const fmtDate = (s?: string | null) => (s ? new Date(s).toLocaleString("en-PK", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");
export const fmtDay = (s?: string | null) => (s ? new Date(s).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" }) : "");
export const fmtDur = (n?: number) => (!n ? "0:00" : `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`);
export const fmtMoney = (n: number, cur = "PKR") => `${cur} ${Number(n).toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;
export const isUrdu = (t: string) => /[\u0600-\u06FF]/.test(t);
export const titleCase = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
