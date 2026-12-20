import { describe, expect, it, vi } from "vitest";
import { handleLine } from "../server.ts";

const call = async (name: string, args: object, f: typeof fetch, readOnly = false) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
      { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o1", readOnly, fetch: f },
    )) ?? "null",
  );

describe("request log, drain and metrics tools (OP-84, OP-83)", () => {
  it("requests_search sends the filters", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ requests: [], nextCursor: null }));
    const res = await call(
      "requests_search",
      { route: "/v1/x", statusCode: "5xx", minDurationMs: 100, limit: 5 },
      f,
    );
    expect(res.result.isError).toBeFalsy();
    const url = new URL(String(f.mock.calls[0]?.[0]));
    expect(url.pathname).toBe("/api/v1/requests");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      orgId: "o1",
      route: "/v1/x",
      statusCode: "5xx",
      minDurationMs: "100",
      limit: "5",
    });
  });

  it("requests_stats and metrics_get read the aggregate routes", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    await call("requests_stats", { groupBy: ["route", "status"], bucket: "5m" }, f);
    const stats = new URL(String(f.mock.calls[0]?.[0]));
    expect(stats.pathname).toBe("/api/v1/requests/stats");
    expect(stats.searchParams.get("groupBy")).toBe("route,status");
    await call("metrics_get", {}, f);
    const m = new URL(String(f.mock.calls[1]?.[0]));
    expect(m.pathname).toBe("/api/v1/observability/metrics");
    expect(m.searchParams.get("format")).toBe("json");
  });

  it("drain creation and deletion are sensitive: a read-only server does not list them", async () => {
    const out = await handleLine(
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      { apiUrl: "http://a", edgeUrl: "http://e", readOnly: true },
    );
    const names = (
      JSON.parse(out ?? "{}") as { result: { tools: { name: string }[] } }
    ).result.tools.map((t) => t.name);
    expect(names).toEqual(
      expect.arrayContaining([
        "requests_search",
        "requests_stats",
        "log_drains_list",
        "metrics_get",
      ]),
    );
    expect(names).not.toContain("log_drain_create");
    expect(names).not.toContain("log_drain_delete");
  });
});
