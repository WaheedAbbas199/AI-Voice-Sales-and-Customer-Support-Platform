import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiError, tokens, RANK } from "@/lib/api";

const json = (status: number, body: any) => new Response(status === 204 ? null : JSON.stringify(body), { status });

describe("api client", () => {
  beforeEach(() => { localStorage.clear(); });
  afterEach(() => vi.restoreAllMocks());

  it("sends the bearer token and JSON body", async () => {
    tokens.save("A1", "R1");
    const f = vi.spyOn(globalThis, "fetch").mockResolvedValue(json(200, { ok: 1 }));
    await api("/customers", { body: { full_name: "x" } });
    const [url, init] = f.mock.calls[0] as [URL, RequestInit];
    expect(String(url)).toContain("/api/v1/customers");
    expect((init.headers as any).Authorization).toBe("Bearer A1");
    expect(init.method).toBe("POST");
  });

  it("turns FastAPI validation errors into readable text", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(json(422, { detail: [{ loc: ["body", "price"], msg: "Input should be a valid number" }] }));
    await expect(api("/products", { body: {} })).rejects.toMatchObject({ status: 422, message: "price: Input should be a valid number" });
  });

  it("explains blocked outbound calls", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(json(409, { detail: { blocked: true, reason: "outside_calling_hours" } }));
    await expect(api("/calls/simulate/outbound", { body: {} })).rejects.toThrow("Blocked: outside calling hours");
  });

  it("reports an unreachable server clearly", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(api("/x")).rejects.toBeInstanceOf(ApiError);
    await expect(api("/x")).rejects.toThrow(/Can't reach the server/);
  });

  it("refreshes an expired access token once and retries", async () => {
    tokens.save("OLD", "R1");
    const f = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(json(401, { detail: "expired" }))
      .mockResolvedValueOnce(json(200, { access_token: "NEW", refresh_token: "R2" }))
      .mockResolvedValueOnce(json(200, { items: [] }));
    const r = await api("/leads");
    expect(r).toEqual({ items: [] });
    expect(tokens.access()).toBe("NEW");
    expect(f).toHaveBeenCalledTimes(3);
  });

  it("returns undefined for 204", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(json(204, null));
    expect(await api("/x", { method: "DELETE" })).toBeUndefined();
  });

  it("ranks roles", () => { expect(RANK.owner).toBeGreaterThan(RANK.admin); expect(RANK.viewer).toBeLessThan(RANK.agent); });
});
