import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const call = async (name: string, args: unknown, f: typeof fetch) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
      { ...base, fetch: f },
    )) ?? "null",
  );

describe("network_ledger and network_contributions (IN-84)", () => {
  it("network_ledger reads GET /network/ledger with the window", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ items: [] }));
    await call("network_ledger", { from: "2026-12-01", to: "today", propertyId: "p1" }, f);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/network/ledger");
    expect([
      u.searchParams.get("from"),
      u.searchParams.get("to"),
      u.searchParams.get("propertyId"),
    ]).toEqual(["2026-12-01", "today", "p1"]);
  });
  it("network_contributions reads GET /network/contributions for one person", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ contributions: [] }));
    await call("network_contributions", { subject: "u_1" }, f);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect([u.pathname, u.searchParams.get("subject")]).toEqual([
      "/api/v1/network/contributions",
      "u_1",
    ]);
  });
});
