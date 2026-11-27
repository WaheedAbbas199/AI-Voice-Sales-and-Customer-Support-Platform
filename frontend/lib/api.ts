export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const BASE = `${API_URL}/api/v1`;

export type User = { id: number; email: string; full_name: string; role: Role; org_id: number; organization?: { id: number; name: string; timezone: string; plan: string } };
export type Role = "viewer" | "agent" | "manager" | "admin" | "owner";
export const RANK: Record<Role, number> = { viewer: 1, agent: 2, manager: 3, admin: 4, owner: 5 };

export class ApiError extends Error {
  constructor(public status: number, message: string, public detail?: unknown) { super(message); }
}

const store = {
  get: (k: string) => (typeof window === "undefined" ? null : window.localStorage.getItem(k)),
  set: (k: string, v: string) => window.localStorage.setItem(k, v),
  del: (k: string) => window.localStorage.removeItem(k),
};
export const tokens = {
  access: () => store.get("vd_access"), refresh: () => store.get("vd_refresh"),
  save: (a: string, r: string) => { store.set("vd_access", a); store.set("vd_refresh", r); },
  clear: () => { store.del("vd_access"); store.del("vd_refresh"); },
};

let refreshing: Promise<boolean> | null = null;
async function refresh(): Promise<boolean> {
  const rt = tokens.refresh();
  if (!rt) return false;
  refreshing ??= fetch(`${BASE}/auth/refresh`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: rt }) })
    .then(async (r) => { if (!r.ok) return false; const d = await r.json(); tokens.save(d.access_token, d.refresh_token); return true; })
    .catch(() => false).finally(() => { refreshing = null; });
  return refreshing;
}

function message(status: number, body: any): string {
  const d = body?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((e) => `${(e.loc || []).slice(1).join(".")}: ${e.msg}`).join("; ");
  if (d?.message) return d.message;
  if (d?.reason) return `Blocked: ${String(d.reason).replace(/_/g, " ")}`;
  return status === 0 ? "Can't reach the server. Check that the API is running." : `Request failed (${status}).`;
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; form?: FormData; query?: Record<string, any> } = {}, retry = true): Promise<T> {
  const url = new URL(`${BASE}${path}`);
  Object.entries(opts.query || {}).forEach(([k, v]) => v !== undefined && v !== "" && v !== null && url.searchParams.set(k, String(v)));
  const headers: Record<string, string> = {};
  const at = tokens.access();
  if (at) headers.Authorization = `Bearer ${at}`;
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  let res: Response;
  try {
    res = await fetch(url, { method: opts.method || (opts.body || opts.form ? "POST" : "GET"), headers, body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined) });
  } catch { throw new ApiError(0, message(0, null)); }
  if (res.status === 401 && retry && (await refresh())) return api<T>(path, opts, false);
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined" && !path.startsWith("/auth/")) { tokens.clear(); window.location.href = "/login"; }
    throw new ApiError(res.status, message(res.status, data), data?.detail);
  }
  return data as T;
}

export const wsUrl = () => `${API_URL.replace(/^http/, "ws")}/ws/live?token=${tokens.access() ?? ""}`;
export type Page<T> = { items: T[]; total: number; page: number; page_size: number };
