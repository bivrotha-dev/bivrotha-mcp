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
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));
const hit = (f: ReturnType<typeof ok>) => {
  const [url, init] = f.mock.calls[0] ?? [];
  return { url: new URL(String(url)), init: (init ?? {}) as RequestInit };
};

describe("subscription metrics, group units and report audiences (AJ-P41)", () => {
  it("query_analytics reads the subscription metrics", async () => {
    const f = ok({ currencies: [] });
    await rpc(
      "query_analytics",
      { kind: "subscriptions", by: "plan", grain: "month", currency: "USD" },
      f,
    );
    const u = hit(f).url;
    expect(u.pathname).toBe("/api/v1/analytics/subscriptions");
    expect(u.searchParams.get("by")).toBe("plan");
    expect(u.searchParams.get("currency")).toBe("USD");
  });

  it("query_analytics counts groups with unit", async () => {
    const f = ok({ rows: [] });
    await rpc("query_analytics", { kind: "funnel", steps: ["a", "b"], unit: "group:store" }, f);
    expect(hit(f).url.searchParams.get("unit")).toBe("group:store");
    const g = ok({ rows: [] });
    await rpc(
      "query_analytics",
      { kind: "query", query: { kind: "retention", from: "2026-12-01" }, unit: "group:store" },
      g,
    );
    expect(JSON.parse(String(hit(g).init.body)).unit).toBe("group:store");
  });

  it("create_audience_from_report posts the report and the cell", async () => {
    const f = ok({ id: "x" });
    const body = {
      name: "Week 1 drop-offs",
      kind: "retention",
      params: { from: "2026-11-01" },
      cell: { day: "2026-11-01", offset: 1, retained: false },
    };
    await rpc("create_audience_from_report", body, f);
    expect(hit(f).url.pathname).toBe("/api/v1/audiences/from-report");
    expect(hit(f).init.method).toBe("POST");
    expect(JSON.parse(String(hit(f).init.body))).toEqual(body);
  });
});
