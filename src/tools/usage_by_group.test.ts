import { describe, expect, it, vi } from "vitest";
import { handleLine } from "../server.ts";

describe("usage_by_group tool (MK-16)", () => {
  it("reads GET /usage with groupBy=group and the range", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ total: 0, rows: [] }));
    const out = await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: "usage_by_group",
          arguments: { orgId: "o1", from: "2026-12-01", to: "2026-12-19", limit: 5 },
        },
      }),
      { apiUrl: "http://a", edgeUrl: "http://e", token: "t", fetch: f },
    );
    expect(JSON.parse(out ?? "null").result.isError).toBeFalsy();
    const url = new URL(String(f.mock.calls[0]?.[0]));
    expect(url.pathname).toBe("/api/v1/usage");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      groupBy: "group",
      orgId: "o1",
      from: "2026-12-01",
      to: "2026-12-19",
      limit: "5",
    });
  });
});
