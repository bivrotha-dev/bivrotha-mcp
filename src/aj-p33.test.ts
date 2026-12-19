import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const P = "11111111-1111-4111-8111-111111111111";
const Q = "22222222-2222-4222-8222-222222222222";
const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const rpc = async (method: string, params: unknown, f?: typeof fetch) =>
  JSON.parse(
    (await handleLine(JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), {
      ...base,
      ...(f ? { fetch: f } : {}),
    })) ?? "null",
  );
const call = (name: string, args: unknown, f: typeof fetch) =>
  rpc("tools/call", { name, arguments: args }, f);
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));

describe("flag history, stats and copy tools (AJ-75)", () => {
  it("flag_history and flag_stats read the flag's routes", async () => {
    const f = ok({ items: [] });
    await call("flag_history", { propertyId: P, key: "k", limit: 5, cursor: "c" }, f);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/flags/k/history");
    expect([u.searchParams.get("propertyId"), u.searchParams.get("limit")]).toEqual([P, "5"]);
    expect(u.searchParams.get("cursor")).toBe("c");

    const g = ok({ variants: [] });
    await call("flag_stats", { propertyId: P, key: "k", days: 7 }, g);
    const s = new URL(String(g.mock.calls[0]?.[0]));
    expect(s.pathname).toBe("/api/v1/flags/k/stats");
    expect(s.searchParams.get("days")).toBe("7");
  });

  it("list_flags passes stale and staleDays", async () => {
    const f = ok([]);
    await call("list_flags", { propertyId: P, stale: true, staleDays: 60 }, f);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect([u.searchParams.get("stale"), u.searchParams.get("staleDays")]).toEqual(["true", "60"]);
  });

  it("copy_flag is a write that posts the target and asks before a confirmed prod write", async () => {
    const { tools } = (await rpc("tools/list", {})).result as {
      tools: { name: string; annotations?: { readOnlyHint?: boolean } }[];
    };
    expect(tools.find((t) => t.name === "copy_flag")?.annotations?.readOnlyHint).toBeFalsy();
    expect(tools.find((t) => t.name === "flag_history")?.annotations?.readOnlyHint).toBe(true);
    const f = ok({ key: "k" });
    await call("copy_flag", { propertyId: P, key: "k", toPropertyId: Q, overwrite: true }, f);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/flags/k/copy");
    const init = f.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({
      toPropertyId: Q,
      enabled: false,
      overwrite: true,
    });
  });
});
