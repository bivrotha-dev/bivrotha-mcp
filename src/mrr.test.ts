import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const rpc = async (name: string, args: unknown, f: typeof fetch) =>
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

describe("mrr_report", () => {
  it("reads GET /analytics/mrr with the grouping, time and unit", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ at: "x", by: "kind", rows: [] }));
    const r = await rpc("mrr_report", { by: "kind", at: "2026-06-01", unit: "group" }, f);
    expect(r.result.isError).toBeFalsy();
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/analytics/mrr");
    expect(["orgId", "by", "at", "unit"].map((k) => u.searchParams.get(k))).toEqual([
      "o",
      "kind",
      "2026-06-01",
      "group",
    ]);
    expect(u.searchParams.has("propertyId")).toBe(false);
  });
});
